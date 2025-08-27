<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Post;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    // Get comments for a post (with replies)
    public function index(Post $post)
    {
        $comments = $post->topLevelComments()
            ->with(['user:id,name,username', 
                   'replies.user:id,name,username', 
                   'replies.replies.user:id,name,username', // Nested replies
                   'likes'])
            ->get();

        return response()->json($comments);
    }

    // Create a new comment or reply
    public function store(Request $request, Post $post)
    {
        $validatedData = $request->validate([
            'content' => 'required|string|max:500',
            'parent_id' => 'nullable|exists:comments,id'
        ]);

        // Check if parent comment belongs to the same post
        if (isset($validatedData['parent_id'])) {
            $parentComment = Comment::find($validatedData['parent_id']);
            if ($parentComment->post_id !== $post->id) {
                return response()->json(['error' => 'Parent comment does not belong to this post'], 400);
            }
        }

        $comment = $post->comments()->create([
            'user_id' => $request->user()->id,
            'content' => $validatedData['content'],
            'parent_id' => $validatedData['parent_id'] ?? null
        ]);

        $comment->load('user:id,name,username');

        return response()->json($comment, 201);
    }

    // Update a comment
    public function update(Request $request, Comment $comment)
    {
        if ($comment->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validatedData = $request->validate([
            'content' => 'required|string|max:500'
        ]);

        $comment->update($validatedData);
        $comment->load('user:id,name,username');

        return response()->json($comment);
    }

    // Delete a comment and its replies
    public function destroy(Request $request, Comment $comment)
    {
        if ($comment->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Delete all replies first (if any)
        $comment->replies()->delete();
        $comment->delete();

        return response()->json(['message' => 'Comment and replies deleted successfully']);
    }

    // Get replies for a specific comment
    public function getReplies(Comment $comment)
    {
        $replies = $comment->replies()
            ->with(['user:id,name,username', 'replies.user:id,name,username', 'likes'])
            ->get();

        return response()->json($replies);
    }
}