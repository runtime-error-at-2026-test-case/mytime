<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/** Password change, "log out everywhere" and login expiry. */
class AccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    private const OLD = 'old-secret-for-tests';
    private const NEW = 'new-secret-for-tests';

    private function user(string $username): User
    {
        return User::create([
            'name' => $username,
            'username' => $username,
            'email' => "{$username}@example.com",
            'password' => self::OLD,
        ]);
    }

    private function logIn(string $username, string $password = self::OLD)
    {
        return $this->postJson('/api/login', ['login' => $username, 'password' => $password]);
    }

    // The guard remembers the last user within one test, so forget it before each request
    private function as(string $token): static
    {
        Auth::forgetGuards();

        return $this->withToken($token);
    }

    private function change(string $token, string $current, string $new = self::NEW, array $extra = [], string $ip = '203.0.113.5')
    {
        return $this->as($token)->withHeader('CF-Connecting-IP', $ip)->postJson('/api/password', $extra + [
            'current_password' => $current,
            'password' => $new,
            'password_confirmation' => $new,
        ]);
    }

    public function test_changing_the_password_ends_every_old_login_and_gives_this_device_a_new_one(): void
    {
        $this->user('owner');
        $this->user('other');
        $here = $this->logIn('owner')->json('access_token');
        $phone = $this->logIn('owner')->json('access_token');
        $stranger = $this->logIn('other')->json('access_token');

        $new = $this->change($here, self::OLD)->assertOk()->json('access_token');

        $this->as($here)->getJson('/api/user')->assertUnauthorized();
        $this->as($phone)->getJson('/api/user')->assertUnauthorized();
        $this->as($new)->getJson('/api/user')->assertOk()->assertJsonPath('username', 'owner');
        $this->as($stranger)->getJson('/api/user')->assertOk()->assertJsonPath('username', 'other');

        $this->logIn('owner', self::OLD)->assertStatus(422);
        $this->logIn('owner', self::NEW)->assertOk();
        $this->logIn('other', self::OLD)->assertOk();
    }

    public function test_the_current_password_is_required(): void
    {
        $user = $this->user('owner');
        $token = $this->logIn('owner')->json('access_token');

        // 422 and not 401: the website logs the user out on every 401
        $this->change($token, 'not-the-password')->assertStatus(422)->assertJsonValidationErrors('current_password');
        $this->change($token, '')->assertStatus(422)->assertJsonValidationErrors('current_password');

        $this->as($token)->getJson('/api/user')->assertOk();
        $this->assertTrue(Hash::check(self::OLD, $user->fresh()->password));
    }

    public function test_weak_unconfirmed_or_unchanged_passwords_are_refused(): void
    {
        $user = $this->user('owner');
        $token = $this->logIn('owner')->json('access_token');

        $this->change($token, self::OLD, 'short')->assertStatus(422)->assertJsonValidationErrors('password');
        $this->change($token, self::OLD, self::NEW, ['password_confirmation' => 'something-else'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->change($token, self::OLD, self::OLD)->assertStatus(422)->assertJsonValidationErrors('password');

        $this->assertTrue(Hash::check(self::OLD, $user->fresh()->password));
    }

    public function test_the_current_password_cannot_be_guessed_with_a_stolen_login(): void
    {
        $user = $this->user('owner');
        $token = $this->logIn('owner')->json('access_token');

        for ($i = 1; $i < 5; $i++) {
            $this->change($token, "guess-{$i}")->assertStatus(422);
        }
        $this->change($token, 'guess-5')->assertStatus(429)->assertJsonStructure(['message', 'retry_after']);

        // Even the right password waits, and the wait does not block the normal login
        $this->change($token, self::OLD)->assertStatus(429);
        $this->assertTrue(Hash::check(self::OLD, $user->fresh()->password));
        $this->logIn('owner')->assertOk();

        $this->travel(301)->seconds();
        $this->change($token, self::OLD)->assertOk();
    }

    public function test_log_out_everywhere_ends_all_logins_of_this_user_only(): void
    {
        $this->user('owner');
        $this->user('other');
        $here = $this->logIn('owner')->json('access_token');
        $phone = $this->logIn('owner')->json('access_token');
        $stranger = $this->logIn('other')->json('access_token');

        $this->as($here)->postJson('/api/logout-everywhere')->assertOk();

        $this->as($here)->getJson('/api/user')->assertUnauthorized();
        $this->as($phone)->getJson('/api/user')->assertUnauthorized();
        $this->as($stranger)->getJson('/api/user')->assertOk();
        $this->logIn('owner')->assertOk();
    }

    public function test_a_login_ends_after_30_days_even_if_it_is_used_every_day(): void
    {
        $this->user('owner');
        $token = $this->logIn('owner')->json('access_token');

        for ($day = 1; $day < 30; $day++) {
            $this->travel(1)->days();
            $this->as($token)->getJson('/api/user')->assertOk();
        }

        $this->travel(1)->days();
        $this->travel(1)->minutes();
        $this->as($token)->getJson('/api/user')->assertUnauthorized();
        $this->logIn('owner')->assertOk();
    }

    public function test_both_actions_need_a_login(): void
    {
        $this->postJson('/api/password', [])->assertUnauthorized();
        $this->postJson('/api/logout-everywhere')->assertUnauthorized();
    }
}
