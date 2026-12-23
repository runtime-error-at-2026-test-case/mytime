<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\ImageStore;
use App\Services\LoginThrottle;
use App\Services\VisitorAddress;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    // Hash of a random string nobody knows; only used to keep timing equal for unknown accounts.
    private const DUMMY_HASH = '$2y$12$Ww2ugQeRLvaaNj4lnlRFl..Cnc8.mXspDOBg6TISnk1NlFw/FFOaa';

    private function lockedResponse(int $seconds)
    {
        $minutes = (int) ceil($seconds / 60);

        return response()->json([
            'message' => "Too many failed attempts. Try again in {$minutes} minute" . ($minutes === 1 ? '' : 's') . '.',
            'retry_after' => $seconds,
        ], 429)->header('Retry-After', (string) $seconds);
    }

    // Postgres compares text case-sensitively, so 'unique:users' alone lets
    // "Lily" and "lily" (or two casings of one email) register as separate users.
    private function uniqueIgnoringCase(string $column, ?int $exceptUserId = null)
    {
        return function ($attribute, $value, $fail) use ($column, $exceptUserId) {
            if (is_string($value)
                && User::whereRaw("lower({$column}) = ?", [mb_strtolower($value)])
                    ->when($exceptUserId, fn ($q) => $q->whereKeyNot($exceptUserId))
                    ->exists()) {
                $fail("The {$column} has already been taken.");
            }
        };
    }

    public function register(Request $request)
    {
        $validatedData = $request->validate([
            'name' => 'required|string|max:255',
            'username' => ['required', 'string', 'max:255', 'regex:/^(?=.*[A-Za-z])[A-Za-z0-9_]+$/', $this->uniqueIgnoringCase('username')],
            'email' => ['required', 'string', 'email', 'max:255', $this->uniqueIgnoringCase('email')],
            'password' => 'required|string|min:8|confirmed',
            'bio' => 'nullable|string|max:500',
        ], [
            'username.regex' => 'Username may only contain letters, numbers and underscores, and must include a letter.',
        ]);

        $user = User::create([
            'name' => $validatedData['name'],
            'username' => $validatedData['username'],
            'email' => $validatedData['email'],
            'password' => Hash::make($validatedData['password']),
            'bio' => $validatedData['bio'] ?? null,
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user->makeVisible('email'),
            'access_token' => $token,
            'token_type' => 'Bearer',
        ], 201);
    }

    public function login(Request $request)
    {
        $request->validate([
            'login' => 'required|string',
            'password' => 'required',
        ]);

        $throttle = new LoginThrottle((string) $request->login, VisitorAddress::of($request));

        // Checked before the password, so even the right password waits out a block.
        if ($seconds = $throttle->secondsLocked()) {
            return $this->lockedResponse($seconds);
        }

        $user = User::where('email', $request->login)
                    ->orWhere('username', $request->login)
                    ->first();

        // Unknown accounts still run a hash check, so response time does not
        // reveal which usernames exist.
        if ($user) {
            $valid = Hash::check($request->password, $user->password);
        } else {
            Hash::check($request->password, self::DUMMY_HASH);
            $valid = false;
        }

        if (! $valid) {
            if ($seconds = $throttle->recordFailure()) {
                return $this->lockedResponse($seconds);
            }

            throw ValidationException::withMessages([
                'login' => ['The provided credentials are incorrect.'],
            ]);
        }

        $throttle->clear();

        // REMOVED: $user->tokens()->delete(); // Allow multiple device login
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user->makeVisible('email'),
            'access_token' => $token,
            'token_type' => 'Bearer',
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out successfully']);
    }

    // Ends every login of this user, on this device too
    public function logoutEverywhere(Request $request)
    {
        $request->user()->tokens()->delete();

        return response()->json(['message' => 'Logged out on all devices.']);
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed|different:current_password',
        ], [
            'password.different' => 'The new password must be different from the current one.',
        ]);

        $user = $request->user();

        // Same 5-try block as the login page, so a stolen login can't be used to
        // guess the password. Counted apart from it: the key is made with the app's
        // secret, so nobody can block it by typing it as a username.
        $key = hash_hmac('sha256', 'change-password|' . $user->id, config('app.key'));
        $throttle = new LoginThrottle($key, VisitorAddress::of($request));

        if ($seconds = $throttle->secondsLocked()) {
            return $this->lockedResponse($seconds);
        }

        if (! Hash::check($request->current_password, $user->password)) {
            if ($seconds = $throttle->recordFailure()) {
                return $this->lockedResponse($seconds);
            }

            throw ValidationException::withMessages([
                'current_password' => ['The current password is incorrect.'],
            ]);
        }

        $throttle->clear();

        // Every old login ends, including this device's: a copy of it could be in
        // someone else's hands. This device carries on with a new one.
        $token = DB::transaction(function () use ($user, $request) {
            $user->update(['password' => Hash::make($request->password)]);
            $user->tokens()->delete();

            return $user->createToken('auth_token')->plainTextToken;
        });

        return response()->json([
            'message' => 'Password changed.',
            'user' => $user->makeVisible('email'),
            'access_token' => $token,
            'token_type' => 'Bearer',
        ]);
    }

    public function updateProfile(Request $request, ImageStore $images)
    {
        $user = $request->user();

        // Picture addresses are never accepted from the browser, only files. An
        // address could point at someone else's server, which would then see
        // everybody who looks at this profile.
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'username' => ['sometimes', 'required', 'string', 'max:255', 'regex:/^(?=.*[A-Za-z])[A-Za-z0-9_]+$/', $this->uniqueIgnoringCase('username', $user->id)],
            'bio' => 'nullable|string|max:500',
            'avatar' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
            'cover' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
            'remove_avatar' => 'sometimes|boolean',
            'remove_cover' => 'sometimes|boolean',
        ], [
            'username.regex' => 'Username may only contain letters, numbers and underscores, and must include a letter.',
        ]);

        $changes = Arr::only($validated, ['name', 'username', 'bio']);
        $uploaded = [];
        $replaced = [];

        try {
            foreach (['avatar' => 'image_url', 'cover' => 'cover_url'] as $field => $column) {
                if ($request->hasFile($field)) {
                    $uploaded[] = $changes[$column] = $images->upload($request->file($field));
                } elseif ($request->boolean("remove_{$field}")) {
                    $changes[$column] = null;
                } else {
                    continue;
                }
                $replaced[] = $user->$column;
            }

            $user->update($changes);
        } catch (Throwable $e) {
            // Don't leave pictures behind that no profile uses
            $images->delete($uploaded);
            Log::error('Profile update failed: ' . $e->getMessage());

            return response()->json([
                'message' => 'Could not save your profile. Please try again.',
            ], 500);
        }

        // Old pictures are deleted only after the new ones are saved
        $images->delete($replaced);

        return response()->json([
            'user' => $user->fresh()->makeVisible('email'),
            'message' => 'Profile updated successfully!'
        ]);
    }
}