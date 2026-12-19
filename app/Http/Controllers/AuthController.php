<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // Postgres compares text case-sensitively, so 'unique:users' alone lets
    // "Lily" and "lily" (or two casings of one email) register as separate users.
    private function uniqueIgnoringCase(string $column)
    {
        return function ($attribute, $value, $fail) use ($column) {
            if (is_string($value)
                && User::whereRaw("lower({$column}) = ?", [mb_strtolower($value)])->exists()) {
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
            'image_url' => 'nullable|url|max:500',
        ], [
            'username.regex' => 'Username may only contain letters, numbers and underscores, and must include a letter.',
        ]);

        $user = User::create([
            'name' => $validatedData['name'],
            'username' => $validatedData['username'],
            'email' => $validatedData['email'],
            'password' => Hash::make($validatedData['password']),
            'bio' => $validatedData['bio'] ?? null,
            'image_url' => $validatedData['image_url'] ?? null,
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

        $user = User::where('email', $request->login)
                    ->orWhere('username', $request->login)
                    ->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'login' => ['The provided credentials are incorrect.'],
            ]);
        }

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

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validatedData = $request->validate([
            'name' => 'sometimes|string|max:255',
            'username' => ['sometimes', 'string', 'max:255', 'regex:/^(?=.*[A-Za-z])[A-Za-z0-9_]+$/', 'unique:users,username,'.$user->id],
            'bio' => 'nullable|string|max:500',
            'image_url' => 'nullable|url|max:500', // Added validation

        ], [
            'username.regex' => 'Username may only contain letters, numbers and underscores, and must include a letter.',
        ]);

        $user->update($validatedData);

        return response()->json([
            'user' => $user->fresh()->makeVisible('email'),
            'message' => 'Profile updated successfully!'
        ]);
    }
}