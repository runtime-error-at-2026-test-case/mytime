<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class CommentController extends Controller
{
    public function index(Post $post)
    {
        // Get ALL comments for this post (not just top-level)
        $comments = Comment::with(['user:id,name,username,image_url'])
            ->where('post_id', $post->id)
            ->get();
    
        // Build nested structure
        $nestedComments = $this->buildNestedComments($comments);
    
        return response()->json($nestedComments);
    }

    public function store(Request $request, Post $post)
{
    // Simple validation first
    $request->validate([
        'content' => 'required|string|max:1000',
        // A reply must point at an existing comment on the same post
        'parent_id' => [
            'nullable',
            'integer',
            Rule::exists('comments', 'id')->where('post_id', $post->id),
        ],
    ]);

    try {
        $comment = Comment::create([
            'content' => $request->content,
            'user_id' => $request->user()->id,
            'post_id' => $post->id,
            'parent_id' => $request->input('parent_id'),
        ]);

        // Load user data
        $comment->load('user:id,name,username,image_url');

        return response()->json($comment, 201);
        
    } catch (\Exception $e) {
        Log::error('Failed to create comment: ' . $e->getMessage());
        return response()->json([
            'error' => 'Failed to create comment',
            'message' => 'Failed to create comment. Please try again.'
        ], 500);
    }
}

    public function destroy(Request $request, Comment $comment)
    {
        if ($comment->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $comment->delete();
        return response()->json(['message' => 'Comment deleted successfully']);
    }

    public function userComments(Request $request)
    {
        $comments = $request->user()->comments()
            ->whereHas('post', fn ($q) => $q->visibleTo($request->user()))
            ->with(['post:id,content,image_url', 'post.user:id,name,username'])
            ->withCount(['replies', 'likes'])
            ->latest()
            ->paginate(10);

        return response()->json($comments);
    }

    public function userCommentsById(Request $request, User $user)
    {
        // Only comments on posts the viewer may see
        $comments = $user->comments()
            ->whereHas('post', fn ($q) => $q->visibleTo($request->user()))
            ->with(['post:id,content,image_url', 'post.user:id,name,username'])
            ->withCount(['replies', 'likes'])
            ->latest()
            ->paginate(10);

        return response()->json($comments);
    }

    // Private method to build nested comments structure
    private function buildNestedComments($comments, $parentId = null)
    {
        $result = [];
    
        foreach ($comments as $comment) {
            if ($comment->parent_id == $parentId) {
                // Clone the comment to avoid reference issues
                $nestedComment = clone $comment;
                $nestedComment->replies = $this->buildNestedComments($comments, $comment->id);
                $result[] = $nestedComment;
            }
        }
    
        return $result;
    }
}