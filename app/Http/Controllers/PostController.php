<?php

namespace App\Http\Controllers;

use App\Models\Post; // <-- Make sure this import exists
use Illuminate\Http\Request;

class PostController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        // Eager load the user relationship and paginate the results
        $posts = Post::with('user:id,name,username')->latest()->paginate(15);
        return response()->json($posts);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'content' => 'required|string|max:500',
            'image' => 'nullable|string',
        ]);

        // Create post associated with the authenticated user
        $post = $request->user()->posts()->create($validatedData);
    
        // Load user relationship for the response
        $post->load('user:id,name,username');

        return response()->json($post, 201); // 201: Created
    }

    /**
     * Display the specified resource.
     */
    public function show(Post $post) // <-- Use Route Model Binding
    {
        // Eager load the user and likes count for the single post
        $post->load('user:id,name,username');
        // Optionally load comments count or other details here later
        return response()->json($post);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Post $post) // <-- Use Route Model Binding
    {
        // Authorization: Check if the authenticated user owns the post
        if ($post->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validatedData = $request->validate([
            'content' => 'sometimes|string|max:500', // 'sometimes' means validate only if present
            'image' => 'nullable|string',
        ]);

        $post->update($validatedData);
        $post->load('user:id,name,username'); // Reload user data for the response

        return response()->json($post);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, Post $post) // <-- Use Route Model Binding & Request
    {
        // Authorization: Check if the authenticated user owns the post
        if ($post->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $post->delete();

        return response()->json(['message' => 'Post deleted successfully']);
    }
}