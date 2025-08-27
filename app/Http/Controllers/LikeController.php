<?php

namespace App\Http\Controllers;

use App\Models\Like;
use App\Models\Post;
use App\Models\Comment; // ← ADD THIS IMPORT
use Illuminate\Http\Request;

class LikeController extends Controller
{
    // Like or unlike any likeable item (post or comment)
    public function togglePostLike(Post $post, Request $request)
    {
        $user = $request->user();
        $existingLike = $post->likes()->where('user_id', $user->id)->first();
    
        if ($existingLike) {
            $existingLike->delete();
            $liked = false;
        } else {
            $like = new Like();
            $like->user_id = $user->id;
            $post->likes()->save($like);
            $liked = true;
        }
    
        $likeCount = $post->likes()->count();
    
        return response()->json([
            'liked' => $liked,
            'like_count' => $likeCount
        ]);
    }

    public function toggleCommentLike(Comment $comment, Request $request)
    {
        $user = $request->user();
        $existingLike = $comment->likes()->where('user_id', $user->id)->first();
    
        if ($existingLike) {
            $existingLike->delete();
            $liked = false;
        } else {
            $like = new Like();
            $like->user_id = $user->id;
            $comment->likes()->save($like);
            $liked = true;
        }
    
        $likeCount = $comment->likes()->count();
    
        return response()->json([
            'liked' => $liked,
            'like_count' => $likeCount
        ]);
    }
    
    // Get likes for a post
    public function getPostLikes(Post $post)
    {
        $likes = $post->likes()->with('user:id,name,username')->get();
        
        return response()->json([
            'likes' => $likes,
            'like_count' => $likes->count()
        ]);
    }

    // Get likes for a comment
    public function getCommentLikes(Comment $comment)
    {
        $likes = $comment->likes()->with('user:id,name,username')->get();
        
        return response()->json([
            'likes' => $likes,
            'like_count' => $likes->count()
        ]);
    }
}