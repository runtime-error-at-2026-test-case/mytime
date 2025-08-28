<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Post;
use Illuminate\Http\Request; // <-- Make sure this import exists
use Illuminate\Support\Facades\Validator;

class CommentController extends Controller
{
    // Get comments for a post
    public function index(Post $post)
    {
        // Load top-level comments, their user info, their replies, and the replies' user info
        $comments = $post->topLevelComments()
            ->with(['user:id,name,username', 'replies.user:id,name,username'])
            ->latest()
            ->get();

        return response()->json($comments);
    }

    // Create a new comment OR a reply
    public function store(Request $request, Post $post)
    {
        // Validate the request
        $validator = Validator::make($request->all(), [
            'content' => 'required|string|max:1000',
            'parent_id' => 'nullable|exists:comments,id' // Ensures parent_id is a valid comment ID if provided
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Create the comment
        $comment = new Comment();
        $comment->content = $request->input('content');
        $comment->user_id = $request->user()->id;
        $comment->post_id = $post->id;

        // Check if this is a reply
        if ($request->has('parent_id') && $request->input('parent_id') !== null) {
            $comment->parent_id = $request->input('parent_id');
        }

        $comment->save();

        // Load the user relationship to send back with the response
        $comment->load('user:id,name,username');

        return response()->json($comment, 201); // 201: Created
    }

    // Delete a comment
    public function destroy(Request $request, Comment $comment) // <-- Changed here
    {
        // Authorization: Check if the authenticated user owns the comment
        if ($comment->user_id !== $request->user()->id) { // <-- Changed here
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $comment->delete();

        return response()->json(['message' => 'Comment deleted successfully']);
    }
}