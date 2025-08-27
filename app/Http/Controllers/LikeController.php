<?php

namespace App\Http\Controllers;

use App\Models\Like;
use App\Models\Post;
use Illuminate\Http\Request;

class LikeController extends Controller
{
    // Like or unlike a post
    public function toggleLike(Post $post, Request $request)
    {
        $user = $request->user();
        
        // Check if user already liked this post
        $existingLike = $post->likes()->where('user_id', $user->id)->first();
        
        if ($existingLike) {
            // Unlike: delete the like
            $existingLike->delete();
            $liked = false;
        } else {
            // Like: create new like
            $like = new Like();
            $like->user_id = $user->id;
            $post->likes()->save($like);
            $liked = true;
        }
        
        // Get updated like count
        $likeCount = $post->likes()->count();
        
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
}