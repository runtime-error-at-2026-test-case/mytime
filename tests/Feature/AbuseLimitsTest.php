<?php

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use App\Services\ImageStore;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Mockery;
use Tests\TestCase;

/** Limits on logins, sign-ups, uploads and comments. */
class AbuseLimitsTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $username): User
    {
        return User::create([
            'name' => $username,
            'username' => $username,
            'email' => "{$username}@example.com",
            'password' => 'secret-for-tests',
        ]);
    }

    private function tryLogin(string $login, string $password, string $ip = '203.0.113.5')
    {
        return $this->withHeader('CF-Connecting-IP', $ip)
            ->postJson('/api/login', ['login' => $login, 'password' => $password]);
    }

    private function signUp(int $i, string $ip = '203.0.113.5')
    {
        return $this->withHeader('CF-Connecting-IP', $ip)->postJson('/api/register', [
            'name' => 'New',
            'username' => "new{$i}",
            'email' => "new{$i}@example.com",
            'password' => 'secret-for-tests',
            'password_confirmation' => 'secret-for-tests',
        ]);
    }

    public function test_one_password_cannot_be_tried_on_many_accounts(): void
    {
        $this->user('attacker');
        $this->user('someone');

        for ($i = 1; $i < 30; $i++) {
            $this->tryLogin("victim{$i}", 'Password123')->assertStatus(422);
            // Logging in to an own account must not reset the count
            if ($i === 15) {
                $this->tryLogin('attacker', 'secret-for-tests')->assertOk();
            }
            $this->travel(3)->seconds();
        }

        $this->tryLogin('victim30', 'Password123')->assertStatus(429)->assertJsonStructure(['message', 'retry_after']);
        $this->tryLogin('someone', 'secret-for-tests')->assertStatus(429);
        // Other people are not affected, and the block ends
        $this->tryLogin('someone', 'secret-for-tests', '198.51.100.7')->assertOk();
        $this->travel(301)->seconds();
        $this->tryLogin('someone', 'secret-for-tests')->assertOk();
    }

    public function test_five_wrong_passwords_still_block_one_account_for_five_minutes(): void
    {
        $this->user('someone');
        for ($i = 0; $i < 4; $i++) {
            $this->tryLogin('someone', 'wrong')->assertStatus(422);
        }
        $this->tryLogin('someone', 'wrong')->assertStatus(429)->assertJson(['retry_after' => 300]);
        $this->tryLogin('someone', 'secret-for-tests')->assertStatus(429);
        $this->travel(301)->seconds();
        $this->tryLogin('someone', 'secret-for-tests')->assertOk();
    }

    public function test_a_burst_of_logins_is_stopped(): void
    {
        $this->user('someone');
        $last = null;
        for ($i = 0; $i < 31; $i++) {
            $last = $this->tryLogin('someone', 'secret-for-tests');
        }
        $last->assertStatus(429)->assertJsonStructure(['message', 'retry_after']);
    }

    public function test_sign_ups_are_limited_per_visitor(): void
    {
        for ($i = 1; $i <= 10; $i++) {
            $this->signUp($i)->assertCreated();
        }
        $this->signUp(11)->assertStatus(429)->assertJsonStructure(['message', 'retry_after']);
        $this->signUp(12, '198.51.100.7')->assertCreated();
    }

    public function test_emails_cannot_be_checked_in_bulk(): void
    {
        for ($i = 0; $i < 30; $i++) {
            $this->withHeader('CF-Connecting-IP', '203.0.113.5')
                ->postJson('/api/register', ['email' => "guess{$i}@example.com"])->assertStatus(422);
        }
        $this->postJson('/api/register', ['email' => 'guess@example.com'])->assertStatus(429);
    }

    public function test_changing_the_end_of_an_ipv6_address_does_not_help(): void
    {
        for ($i = 1; $i <= 10; $i++) {
            $this->signUp($i, "2001:db8:1:2::{$i}")->assertCreated();
        }
        $this->signUp(11, '2001:db8:1:2:aaaa::1')->assertStatus(429);
        $this->signUp(12, '2001:db8:1:3::1')->assertCreated();
    }

    public function test_uploads_are_limited_but_text_posts_are_not(): void
    {
        $store = Mockery::mock(ImageStore::class);
        $store->shouldReceive('uploadMany')->andReturnUsing(
            fn ($files) => array_map(fn () => 'https://example.com/' . Str::random(8) . '.jpg', $files)
        );
        $this->app->instance(ImageStore::class, $store);

        $picture = fn () => UploadedFile::fake()->createWithContent('a.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        ));
        $this->actingAs($this->user('poster'), 'sanctum');

        for ($i = 0; $i < 20; $i++) {
            $this->post('/api/posts', ['images' => [$picture()]], ['Accept' => 'application/json'])->assertCreated();
        }
        $this->post('/api/posts', ['images' => [$picture()]], ['Accept' => 'application/json'])->assertStatus(429);
        $this->postJson('/api/upload-image')->assertStatus(429);
        $this->postJson('/api/posts', ['content' => 'only text'])->assertCreated();

        // Each account has its own limit
        $this->actingAs($this->user('other'), 'sanctum');
        $this->post('/api/posts', ['images' => [$picture()]], ['Accept' => 'application/json'])->assertCreated();
    }

    public function test_a_signed_in_account_cannot_flood_the_api(): void
    {
        $this->actingAs($this->user('someone'), 'sanctum');
        for ($i = 0; $i < 120; $i++) {
            $this->getJson('/api/user')->assertOk();
        }
        $this->getJson('/api/user')->assertStatus(429);
    }

    public function test_reply_chains_stop_at_six_levels(): void
    {
        $user = $this->user('someone');
        $post = Post::create(['user_id' => $user->id, 'content' => 'hi']);
        $this->actingAs($user, 'sanctum');

        $parent = null;
        for ($level = 1; $level <= 6; $level++) {
            $parent = $this->postJson("/api/posts/{$post->id}/comments", ['content' => "level {$level}", 'parent_id' => $parent])
                ->assertCreated()->json('id');
        }
        $this->postJson("/api/posts/{$post->id}/comments", ['content' => 'level 7', 'parent_id' => $parent])
            ->assertStatus(422)->assertJsonValidationErrors('parent_id');

        // The nested list still arrives complete
        $this->getJson("/api/posts/{$post->id}/comments")->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.replies.0.replies.0.replies.0.replies.0.replies.0.content', 'level 6')
            ->assertJsonPath('0.replies.0.replies.0.replies.0.replies.0.replies.0.replies', []);
    }

    private function fillComments(Post $post, User $author, int $count): void
    {
        $row = ['user_id' => $author->id, 'post_id' => $post->id, 'content' => 'x', 'created_at' => now(), 'updated_at' => now()];
        foreach (array_chunk(array_fill(0, $count, $row), 100) as $rows) {
            Comment::insert($rows);
        }
    }

    public function test_one_person_cannot_fill_a_post_with_comments(): void
    {
        $owner = $this->user('owner');
        $flooder = $this->user('flooder');
        $flooder->followings()->attach($owner->id, ['status' => 'accepted']);
        $post = Post::create(['user_id' => $owner->id, 'content' => 'hi']);

        $this->fillComments($post, $flooder, 200);
        $this->actingAs($flooder, 'sanctum')
            ->postJson("/api/posts/{$post->id}/comments", ['content' => 'one more'])->assertStatus(422);
        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/posts/{$post->id}/comments", ['content' => 'mine'])->assertCreated();
    }

    public function test_a_post_has_a_total_comment_limit(): void
    {
        $owner = $this->user('owner');
        $post = Post::create(['user_id' => $owner->id, 'content' => 'hi']);
        $this->fillComments($post, $this->user('others'), 2000);

        $this->actingAs($owner, 'sanctum');
        $this->postJson("/api/posts/{$post->id}/comments", ['content' => 'too many'])->assertStatus(422);
        $this->getJson("/api/posts/{$post->id}/comments")->assertOk()->assertJsonCount(2000);
        $this->deleteJson("/api/posts/{$post->id}")->assertOk();
    }

    public function test_comments_are_limited_per_minute(): void
    {
        $owner = $this->user('owner');
        $post = Post::create(['user_id' => $owner->id, 'content' => 'hi']);
        $this->actingAs($owner, 'sanctum');
        for ($i = 0; $i < 20; $i++) {
            $this->postJson("/api/posts/{$post->id}/comments", ['content' => 'x'])->assertCreated();
        }
        $this->postJson("/api/posts/{$post->id}/comments", ['content' => 'x'])->assertStatus(429);
    }
}
