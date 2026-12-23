<?php

namespace App\Services;

use App\Models\Post;
use App\Models\User;
use Cloudinary\Cloudinary;
use Cloudinary\Configuration\Configuration;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/** Saves and deletes the app's pictures on Cloudinary. */
class ImageStore
{
    private const FOLDER = 'social_app';

    /** Uploads one picture and returns its address. */
    public function upload(UploadedFile $file): string
    {
        $result = $this->client()->uploadApi()->upload($file->getRealPath(), [
            'folder' => self::FOLDER,
            // Long random name, so a picture's address can't be guessed
            'public_id' => 'img_' . Str::random(40),
            'overwrite' => false,
            'resource_type' => 'image',
        ]);

        return $result['secure_url'];
    }

    /**
     * Uploads several pictures. If one fails, the ones already uploaded are
     * deleted again so nothing is left behind.
     *
     * @param  UploadedFile[]  $files
     * @return string[]
     */
    public function uploadMany(array $files): array
    {
        $urls = [];

        try {
            foreach ($files as $file) {
                $urls[] = $this->upload($file);
            }
        } catch (Throwable $e) {
            $this->delete($urls);
            throw $e;
        }

        return $urls;
    }

    /**
     * Deletes pictures the app uploaded. Addresses that aren't in our own
     * Cloudinary folder are ignored. A failure is logged, never thrown: the
     * user's own action (deleting a post, changing a picture) still succeeds.
     *
     * Call this after the caller's own row is saved or deleted. A picture that
     * a profile or post still uses belongs to someone else and is kept.
     */
    public function delete(iterable $urls): void
    {
        foreach ($urls as $url) {
            $publicId = $this->publicId($url);
            if (! $publicId) {
                continue;
            }

            try {
                if ($this->isInUse($publicId)) {
                    Log::warning("Kept picture {$publicId}: a profile or post still uses it.");
                    continue;
                }

                // invalidate also clears the copies Cloudinary keeps in its cache
                $this->client()->uploadApi()->destroy($publicId, ['invalidate' => true]);
            } catch (Throwable $e) {
                Log::warning('Could not delete picture from Cloudinary: ' . $e->getMessage());
            }
        }
    }

    /** "https://res.cloudinary.com/<cloud>/image/upload/v1/social_app/img_x.jpg" => "social_app/img_x" */
    public function publicId(?string $url): ?string
    {
        $pattern = '#^https://res\.cloudinary\.com/' . preg_quote((string) config('cloudinary.cloud_name'), '#')
            . '/image/upload/(?:v\d+/)?(' . self::FOLDER . '/[A-Za-z0-9_]+)\.[A-Za-z0-9]+$#';

        return preg_match($pattern, (string) $url, $m) ? $m[1] : null;
    }

    // Compares the picture's name, not the whole address, because one picture can
    // be written as several addresses (another version number or file type).
    private function isInUse(string $publicId): bool
    {
        $pattern = '%/' . basename($publicId) . '.%';

        return User::where('image_url', 'like', $pattern)->orWhere('cover_url', 'like', $pattern)->exists()
            || Post::where('image_url', 'like', $pattern)
                ->orWhereRaw('cast(image_urls as text) like ?', [$pattern])
                ->exists();
    }

    protected function client(): Cloudinary
    {
        $configuration = new Configuration();
        $configuration->cloud->cloudName = config('cloudinary.cloud_name');
        $configuration->cloud->apiKey = config('cloudinary.api_key');
        $configuration->cloud->apiSecret = config('cloudinary.api_secret');
        $configuration->url->secure = true;

        return new Cloudinary($configuration);
    }
}
