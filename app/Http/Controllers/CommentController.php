<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CommentController extends Controller
{
    // The site shows six levels of replies (maxDepth in Comment.js)
    private const MAX_DEPTH = 6;
    private const MAX_PER_POST = 2000;
    // Lower than the post's limit, so one person can't use up everyone's space
    private const MAX_PER_USER = 200;

    public function index(Post $post)
    {
        // Get ALL comments for this post (not just top-level)
        $comments = Comment::with(['user:id,name,username,image_url'])
            ->where('post_id', $post->id)
            ->get();
    
        // Build nested structure
        $nestedComments = $this->buildNestedComments($comments->groupBy(fn ($c) => $c->parent_id ?? 0));
    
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

    $this->ensureRoomFor($request, $post);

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

    // Without these limits one person could make a post's comments too deep or too
    // many to load, for everyone who can see the post.
    private function ensureRoomFor(Request $request, Post $post): void
    {
        $parents = $post->comments()->pluck('parent_id', 'id');

        if ($parents->count() >= self::MAX_PER_POST) {
            throw ValidationException::withMessages(['content' => 'This post has reached its comment limit.']);
        }

        if ($post->comments()->where('user_id', $request->user()->id)->count() >= self::MAX_PER_USER) {
            throw ValidationException::withMessages(['content' => 'You have reached your comment limit on this post.']);
        }

        $depth = 1;
        for ($id = $request->input('parent_id'); $id; $id = $parents[$id] ?? null) {
            if (++$depth > self::MAX_DEPTH) {
                throw ValidationException::withMessages(['parent_id' => 'This conversation is too deep. Please reply to an earlier comment.']);
            }
        }
    }

    // $byParent: the post's comments grouped by the comment they answer (0 = none),
    // so each comment is looked at once however many there are
    private function buildNestedComments($byParent, $parentId = 0)
    {
        $result = [];

        foreach ($byParent[$parentId] ?? [] as $comment) {
            $comment->replies = $this->buildNestedComments($byParent, $comment->id);
            $result[] = $comment;
        }

        return $result;
    }
}
