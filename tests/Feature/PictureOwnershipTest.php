<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;
use App\Services\ImageStore;
use Cloudinary\Api\ApiResponse;
use Cloudinary\Api\Upload\UploadApi;
use Cloudinary\Cloudinary;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;
use Tests\TestCase;

/** One user must never be able to delete another user's picture. */
class PictureOwnershipTest extends TestCase
{
    use RefreshDatabase;

    /** @var string[] Pictures the app asked Cloudinary to delete */
    private array $destroyed = [];

    protected function setUp(): void
    {
        parent::setUp();
        config(['cloudinary.cloud_name' => 'testcloud']);

        // Nothing here talks to the real Cloudinary
        $api = Mockery::mock(UploadApi::class);
        $api->shouldReceive('destroy')->andReturnUsing(function ($publicId) {
            $this->destroyed[] = $publicId;

            return new ApiResponse(['result' => 'ok'], []);
        });
        $cloudinary = Mockery::mock(Cloudinary::class);
        $cloudinary->shouldReceive('uploadApi')->andReturn($api);
        $store = Mockery::mock(ImageStore::class)->makePartial()->shouldAllowMockingProtectedMethods();
        $store->shouldReceive('client')->andReturn($cloudinary);
        $this->app->instance(ImageStore::class, $store);
    }

    private function picture(string $name, string $version = 'v1/', string $type = 'jpg'): string
    {
        return "https://res.cloudinary.com/testcloud/image/upload/{$version}social_app/{$name}.{$type}";
    }

    private function user(string $username, array $extra = []): User
    {
        return User::create($extra + [
            'name' => $username,
            'username' => $username,
            'email' => "{$username}@example.com",
            'password' => 'secret-for-tests',
        ]);
    }

    private function removeAvatar(User $user): void
    {
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/profile/update', ['remove_avatar' => 1])
            ->assertOk();
    }

    public function test_sign_up_ignores_a_picture_address(): void
    {
        $this->postJson('/api/register', [
            'name' => 'New',
            'username' => 'newuser',
            'email' => 'new@example.com',
            'password' => 'secret-for-tests',
            'password_confirmation' => 'secret-for-tests',
            'image_url' => $this->picture('img_victim'),
        ])->assertCreated();

        $this->assertNull(User::where('username', 'newuser')->sole()->image_url);
    }

    public function test_an_account_holding_someone_elses_picture_cannot_delete_it(): void
    {
        $this->user('victim', [
            'image_url' => $this->picture('img_avatar'),
            'cover_url' => $this->picture('img_cover'),
        ]);
        $author = $this->user('author');
        Post::create([
            'user_id' => $author->id,
            'image_url' => $this->picture('img_first'),
            'image_urls' => [$this->picture('img_first'), $this->picture('img_second')],
        ]);
        // Posts from before multiple pictures only have image_url
        Post::create(['user_id' => $author->id, 'image_url' => $this->picture('img_old')]);

        foreach (['img_avatar', 'img_cover', 'img_first', 'img_second', 'img_old'] as $i => $name) {
            $this->removeAvatar($this->user("attacker{$i}", ['image_url' => $this->picture($name)]));
            // The same picture, written differently
            $this->removeAvatar($this->user("sneaky{$i}", ['image_url' => $this->picture($name, '', 'png')]));
        }

        $this->assertSame([], $this->destroyed);
    }

    public function test_users_can_still_delete_their_own_pictures(): void
    {
        $user = $this->user('owner', ['image_url' => $this->picture('img_mine')]);
        $post = Post::create([
            'user_id' => $user->id,
            'image_url' => $this->picture('img_a'),
            'image_urls' => [$this->picture('img_a'), $this->picture('img_b')],
        ]);

        $this->removeAvatar($user);
        $this->actingAs($user, 'sanctum')->deleteJson("/api/posts/{$post->id}")->assertOk();

        $this->assertSame(['social_app/img_mine', 'social_app/img_a', 'social_app/img_b'], $this->destroyed);
    }
}
