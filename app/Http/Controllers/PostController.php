<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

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
            ->paginate(15); // FIXED: Changed back to paginate(15) for consistency

        return response()->json($posts);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'content' => 'required|string|max:500',
            'image_url' => 'nullable|url|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $post = $request->user()->posts()->create($request->all());
    
        $post->load('user:id,name,username,image_url');
        $post->loadCount(['likes', 'comments']);

        return response()->json($post, 201);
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
            'content' => 'sometimes|string|max:500',
            'image_url' => 'nullable|url|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $post->update($request->all());
        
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

    // Additional method to get user's specific posts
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