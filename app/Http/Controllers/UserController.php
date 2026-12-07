<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Post; // ADD THIS IMPORT
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $currentUserId = $request->user()->id;

        $users = User::where('id', '!=', $currentUserId)
                    ->select('id', 'name', 'username', 'image_url', 'bio', 'created_at')
                    ->withCount(['followers', 'followings', 'posts'])
                    ->withExists(['followers as is_followed_by_auth' => function ($query) use ($currentUserId) {
                        $query->where('follower_id', $currentUserId);
                    }])
                    ->latest()
                    ->get();
    
        return response()->json($users);
    }

    public function show(User $user)
    {
        return response()->json([
            'user' => $user,
            'followers_count' => $user->followers()->count(),
            'following_count' => $user->followings()->count(),
            'posts_count' => $user->posts()->count()
        ]);
    }

    public function userPosts($username)
    {
        $user = User::where('username', $username)->firstOrFail();
    
        // FIXED: Changed from User::where to Post::where
        $posts = Post::where('user_id', $user->id)
                    ->with(['user:id,name,username,image_url'])
                    ->withCount(['likes', 'comments'])
                    ->latest()
                    ->get();
    
        return response()->json($posts);
    }
}