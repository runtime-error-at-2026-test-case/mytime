<?php

namespace App\Http\Controllers;

use App\Models\Like;
use App\Models\Post;
use App\Models\Comment;
use Illuminate\Http\Request;

class LikeController extends Controller
{
    public function togglePostLike(Post $post, Request $request)
    {
        try {
            $user = $request->user();
            
            // Check if already liked using polymorphic relationship
            $existingLike = Like::where('user_id', $user->id)
                              ->where('likeable_id', $post->id)
                              ->where('likeable_type', Post::class)
                              ->first();

            if ($existingLike) {
                // Unlike
                $existingLike->delete();
                $liked = false;
            } else {
                // Like
                Like::create([
                    'user_id' => $user->id,
                    'likeable_id' => $post->id,
                    'likeable_type' => Post::class
                ]);
                $liked = true;
            }

            // Get updated count using polymorphic relationship
            $likeCount = Like::where('likeable_id', $post->id)
                           ->where('likeable_type', Post::class)
                           ->count();

            return response()->json([
                'liked' => $liked,
                'like_count' => $likeCount
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to toggle like',
                'message' => 'An error occurred while processing like request'
            ], 500);
        }
    }

    public function toggleCommentLike(Comment $comment, Request $request)
    {
        try {
            $user = $request->user();
            
            // Check if already liked using polymorphic relationship
            $existingLike = Like::where('user_id', $user->id)
                              ->where('likeable_id', $comment->id)
                              ->where('likeable_type', Comment::class)
                              ->first();

            if ($existingLike) {
                $existingLike->delete();
                $liked = false;
            } else {
                Like::create([
                    'user_id' => $user->id,
                    'likeable_id' => $comment->id,
                    'likeable_type' => Comment::class
                ]);
                $liked = true;
            }

            $likeCount = Like::where('likeable_id', $comment->id)
                           ->where('likeable_type', Comment::class)
                           ->count();

            return response()->json([
                'liked' => $liked,
                'like_count' => $likeCount
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to toggle like',
                'message' => 'An error occurred while processing like request'
            ], 500);
        }
    }

    public function getPostLikes(Post $post)
{
    $likes = Like::where('likeable_id', $post->id)
               ->where('likeable_type', Post::class)
               ->with('user:id,name,username,image_url')
               ->get();
    
    return response()->json([
        'likes' => $likes,
        'like_count' => $likes->count()
    ]);
}

    public function getCommentLikes(Comment $comment)
{
    $likes = Like::where('likeable_id', $comment->id)
               ->where('likeable_type', Comment::class)
               ->with('user:id,name,username,image_url')
               ->get();
    
    return response()->json([
        'likes' => $likes,
        'like_count' => $likes->count()
    ]);
}
}