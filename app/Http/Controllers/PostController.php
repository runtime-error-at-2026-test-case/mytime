<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Services\ImageStore;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Throwable;
use Illuminate\Support\Facades\Log;

class PostController extends Controller
{
    private const MAX_IMAGES = 10;

    public function __construct(private ImageStore $images)
    {
    }

    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $posts = Post::with('user:id,name,username,image_url')
            ->withCount(['likes', 'comments'])
            ->withExists(['likes as is_liked' => fn ($q) => $q->where('user_id', $userId)])
            ->visibleTo($request->user())
            ->latest()
            ->paginate(15);

        return response()->json($posts);
    }

    public function feed(Request $request)
    {
        $user = $request->user();

        // Posts from users the current user follows, plus their own
        $followingIds = $user->followings()->pluck('following_id');
        $followingIds[] = $user->id;

        $posts = Post::with('user:id,name,username,image_url')
            ->withCount(['likes', 'comments'])
            ->withExists(['likes as is_liked' => fn ($q) => $q->where('user_id', $user->id)])
            ->whereIn('user_id', $followingIds)
            ->latest()
            ->paginate(15);

        return response()->json($posts);
    }

    // Explore grid: posts from the user's followers (people who follow them).
    // If nobody follows the user, or their followers haven't posted, they get
    // a random selection of other users' posts instead.
    public function explore(Request $request)
    {
        $user = $request->user();
        $followerIds = $user->followers()->pluck('follower_id');

        // Only posts from people who follow this user. A user's posts stay
        // private on Explore until they follow someone (no random fallback).
        if ($followerIds->isEmpty()) {
            return response()->json(['data' => []]);
        }

        $posts = Post::with('user:id,name,username,image_url')
            ->withCount(['likes', 'comments'])
            ->withExists(['likes as is_liked' => fn ($q) => $q->where('user_id', $user->id)])
            ->whereIn('user_id', $followerIds)
            ->latest()
            ->limit(60)
            ->get();

        return response()->json(['data' => $posts]);
    }

    public function store(Request $request)
    {
        // Pictures are optional. 'images' is a list; 'image' is one picture, as
        // sent by older versions of the site.
        $files = $this->uploadedImages($request);

        $validator = Validator::make($request->all(), [
            'content' => 'nullable|string|max:500',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'images' => 'nullable|array|max:' . self::MAX_IMAGES,
            'images.*' => 'image|mimes:jpeg,png,jpg,gif,webp|max:5120',
        ], [
            'images.max' => 'You can add up to ' . self::MAX_IMAGES . ' pictures to one post.',
            'images.*.image' => 'Only pictures can be added to a post.',
            'images.*.mimes' => 'Pictures must be JPEG, PNG, GIF or WEBP.',
            'images.*.max' => 'Each picture must be smaller than 5MB.',
            'images.*.uploaded' => 'A picture could not be uploaded. It may be too large.',
        ]);

        // Custom validation to ensure at least one field is present
        $validator->after(function ($validator) use ($request, $files) {
            if (blank($request->input('content')) && !$files) {
                $validator->errors()->add('content', 'Either content or image is required.');
            }
        });

        if ($validator->fails()) {
            return response()->json([
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $urls = $this->images->uploadMany($files);
        } catch (Throwable $e) {
            Log::error('Cloudinary upload failed: ' . $e->getMessage());
            return response()->json([
                'error' => 'Image upload failed',
                'message' => 'Image upload failed. Please try again.'
            ], 500);
        }

        $post = Post::create([
            'user_id' => $request->user()->id,
            'content' => $request->input('content'),
            'image_url' => $urls[0] ?? null,
            'image_urls' => $urls ?: null,
        ]);

        $post->load('user:id,name,username,image_url');
        $post->loadCount(['likes', 'comments']);

        return response()->json($post, 201);
    }

    /** @return \Illuminate\Http\UploadedFile[] */
    private function uploadedImages(Request $request): array
    {
        $files = $request->file('images') ?? $request->file('image') ?? [];

        return array_values(is_array($files) ? $files : [$files]);
    }

    public function show(Post $post)
    {
        $post->load([
            'user:id,name,username,image_url',
            'likes.user:id,name,username',
            'comments.user:id,name,username',
            'comments.replies.user:id,name,username'
        ]);
        $post->loadCount(['likes', 'comments']);
    
        return response()->json($post);
    }

    public function update(Request $request, Post $post)
    {
        if ($post->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validator = Validator::make($request->all(), [
            'content' => 'nullable|string|max:500',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
        ]);

        // Custom validation (the post's existing image also counts)
        $validator->after(function ($validator) use ($request, $post) {
            if (empty($request->content) && !$request->hasFile('image') && !$post->image_url) {
                $validator->errors()->add('content', 'Either content or image is required.');
            }
        });

        if ($validator->fails()) {
            return response()->json([
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $updateData = [];
        
        // Update content if provided
        if ($request->has('content')) {
            $updateData['content'] = $request->content;
        }

        // Handle image upload if present
        if ($request->hasFile('image')) {
            try {
                $imageUrl = $this->images->upload($request->file('image'));
                $updateData['image_url'] = $imageUrl;
                $updateData['image_urls'] = [$imageUrl];
            } catch (Throwable $e) {
                Log::error('Cloudinary upload failed: ' . $e->getMessage());
                return response()->json([
                    'error' => 'Image upload failed',
                    'message' => 'Image upload failed. Please try again.'
                ], 500);
            }
        }

        $oldImages = $post->allImageUrls();
        $post->update($updateData);

        // A replaced picture shouldn't stay reachable
        if (isset($updateData['image_urls'])) {
            $this->images->delete($oldImages);
        }
        
        $post->load('user:id,name,username,image_url');
        $post->loadCount(['likes', 'comments']);

        return response()->json($post);
    }

    public function destroy(Request $request, Post $post)
    {
        if ($post->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $imageUrls = $post->allImageUrls();
        $post->delete();
        // Deleting a post also deletes its pictures from Cloudinary
        $this->images->delete($imageUrls);

        return response()->json(['message' => 'Post deleted successfully']);
    }

}