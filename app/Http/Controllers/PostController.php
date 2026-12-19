<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Cloudinary\Cloudinary;
use Cloudinary\Configuration\Configuration;
use Exception;
use Illuminate\Support\Facades\Log;

class PostController extends Controller
{
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $posts = Post::with('user:id,name,username,image_url')
            ->withCount(['likes', 'comments'])
            ->withExists(['likes as is_liked' => fn ($q) => $q->where('user_id', $userId)])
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

        $base = fn () => Post::with('user:id,name,username,image_url')
            ->withCount(['likes', 'comments'])
            ->withExists(['likes as is_liked' => fn ($q) => $q->where('user_id', $user->id)]);

        if ($followerIds->isNotEmpty()) {
            $posts = $base()->whereIn('user_id', $followerIds)->latest()->limit(60)->get();

            if ($posts->isNotEmpty()) {
                return response()->json(['mode' => 'followers', 'data' => $posts]);
            }
        }

        $posts = $base()->where('user_id', '!=', $user->id)->inRandomOrder()->limit(30)->get();

        return response()->json(['mode' => 'random', 'data' => $posts]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'content' => 'nullable|string|max:500',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
        ]);

        // Custom validation to ensure at least one field is present
        $validator->after(function ($validator) use ($request) {
            if (empty($request->content) && !$request->hasFile('image')) {
                $validator->errors()->add('content', 'Either content or image is required.');
            }
        });

        if ($validator->fails()) {
            return response()->json([
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $postData = ['user_id' => $request->user()->id];
        
        // Add content if provided
        if ($request->has('content') && !empty($request->content)) {
            $postData['content'] = $request->content;
        }

        // Handle image upload if present
        if ($request->hasFile('image')) {
            try {
                $imageUrl = $this->uploadToCloudinary($request->file('image'));
                $postData['image_url'] = $imageUrl;
            } catch (Exception $e) {
                Log::error('Cloudinary upload failed: ' . $e->getMessage());
                return response()->json([
                    'error' => 'Image upload failed',
                    'message' => 'Image upload failed. Please try again.'
                ], 500);
            }
        }

        $post = Post::create($postData);
        
        $post->load('user:id,name,username,image_url');
        $post->loadCount(['likes', 'comments']);

        return response()->json($post, 201);
    }

    private function uploadToCloudinary($file)
    {
        $configuration = new Configuration();
        $configuration->cloud->cloudName = config('cloudinary.cloud_name');
        $configuration->cloud->apiKey = config('cloudinary.api_key');
        $configuration->cloud->apiSecret = config('cloudinary.api_secret');
        $configuration->url->secure = true;

        $cloudinary = new Cloudinary($configuration);

        $uploadResult = $cloudinary->uploadApi()->upload(
            $file->getRealPath(),
            [
                'folder' => 'social_app',
                'public_id' => 'img_' . time() . '_' . uniqid(),
                'overwrite' => true,
                'resource_type' => 'image'
            ]
        );

        return $uploadResult['secure_url'];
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
                $imageUrl = $this->uploadToCloudinary($request->file('image'));
                $updateData['image_url'] = $imageUrl;
            } catch (Exception $e) {
                Log::error('Cloudinary upload failed: ' . $e->getMessage());
                return response()->json([
                    'error' => 'Image upload failed',
                    'message' => 'Image upload failed. Please try again.'
                ], 500);
            }
        }

        $post->update($updateData);
        
        $post->load('user:id,name,username,image_url');
        $post->loadCount(['likes', 'comments']);

        return response()->json($post);
    }

    public function destroy(Request $request, Post $post)
    {
        if ($post->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $post->delete();

        return response()->json(['message' => 'Post deleted successfully']);
    }

}