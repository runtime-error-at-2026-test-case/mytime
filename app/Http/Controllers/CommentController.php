<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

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
        try {
            $request->validate([
                'content' => 'required|string|max:1000',
                'parent_id' => 'nullable|exists:comments,id'
            ]);

            $comment = Comment::create([
                'content' => $request->content,
                'user_id' => $request->user()->id,
                'post_id' => $post->id,
                'parent_id' => $request->parent_id
            ]);

            $comment->load('user:id,name,username,image_url');

            return response()->json($comment, 201);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'messages' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to create comment',
                'message' => 'An error occurred while creating the comment'
            ], 500);
        }
    }

    public function destroy(Request $request, Comment $comment)
    {
        try {
            if ($comment->user_id !== $request->user()->id) {
                return response()->json([
                    'error' => 'Unauthorized',
                    'message' => 'You can only delete your own comments'
                ], 403);
            }

            $comment->delete();
            return response()->json(['message' => 'Comment deleted successfully']);
            
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Comment deletion failed',
                'message' => 'An error occurred while deleting the comment'
            ], 500);
        }
    }

    public function userComments(Request $request)
    {
        $comments = $request->user()->comments()
            ->with(['post:id,content,image_url', 'post.user:id,name,username'])
            ->withCount(['replies', 'likes'])
            ->latest()
            ->paginate(10);

        return response()->json($comments);
    }

    public function userCommentsById(User $user)
    {
        $comments = $user->comments()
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