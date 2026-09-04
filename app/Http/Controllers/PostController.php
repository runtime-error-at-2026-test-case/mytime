<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Cloudinary\Cloudinary;
use Cloudinary\Configuration\Configuration;
use Exception;

class PostController extends Controller
{
    public function index()
    {
        $posts = Post::with([
                'user:id,name,username,image_url',
                'likes.user:id,name,username',
                'comments.user:id,name,username'
            ])
            ->withCount(['likes', 'comments'])
            ->latest()
            ->paginate(15);

        return response()->json($posts);
    }

    public function feed(Request $request)
    {
        $user = $request->user();
        
        // Get IDs of users that current user follows
        $followingIds = $user->followings()->pluck('following_id');
        $followingIds[] = $user->id; // Include own posts
        
        $posts = Post::with([
                'user:id,name,username,image_url',
                'likes.user:id,name,username',
                'comments.user:id,name,username'
            ])
            ->withCount(['likes', 'comments'])
            ->whereIn('user_id', $followingIds)
            ->latest()
            ->paginate(15);

        return response()->json($posts);
    }

    public function store(Request $request)
    {
        try {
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
                    'error' => 'Validation failed',
                    'messages' => $validator->errors()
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
                    return response()->json([
                        'error' => 'Image upload failed',
                        'message' => 'Failed to upload image to cloud storage'
                    ], 500);
                }
            }

            $post = Post::create($postData);
            
            $post->load('user:id,name,username,image_url');
            $post->loadCount(['likes', 'comments']);

            return response()->json($post, 201);
            
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Post creation failed',
                'message' => 'An error occurred while creating the post'
            ], 500);
        }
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
        try {
            if ($post->user_id !== $request->user()->id) {
                return response()->json([
                    'error' => 'Unauthorized',
                    'message' => 'You can only edit your own posts'
                ], 403);
            }

            $validator = Validator::make($request->all(), [
                'content' => 'nullable|string|max:500',
                'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            ]);

            // Custom validation
            $validator->after(function ($validator) use ($request) {
                if (empty($request->content) && !$request->hasFile('image')) {
                    $validator->errors()->add('content', 'Either content or image is required.');
                }
            });

            if ($validator->fails()) {
                return response()->json([
                    'error' => 'Validation failed',
                    'messages' => $validator->errors()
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
                    return response()->json([
                        'error' => 'Image upload failed',
                        'message' => 'Failed to upload image to cloud storage'
                    ], 500);
                }
            }

            $post->update($updateData);
            
            $post->load('user:id,name,username,image_url');
            $post->loadCount(['likes', 'comments']);

            return response()->json($post);
            
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Post update failed',
                'message' => 'An error occurred while updating the post'
            ], 500);
        }
    }

    public function destroy(Request $request, Post $post)
    {
        try {
            if ($post->user_id !== $request->user()->id) {
                return response()->json([
                    'error' => 'Unauthorized',
                    'message' => 'You can only delete your own posts'
                ], 403);
            }

            $post->delete();

            return response()->json(['message' => 'Post deleted successfully']);
            
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Post deletion failed',
                'message' => 'An error occurred while deleting the post'
            ], 500);
        }
    }

    public function userPosts($userId)
    {
        $posts = Post::where('user_id', $userId)
                    ->with(['user:id,name,username,image_url'])
                    ->withCount(['likes', 'comments'])
                    ->latest()
                    ->get();

        return response()->json($posts);
    }
}