<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Post; // ADD THIS IMPORT
use Illuminate\Http\Request;
use App\Http\Resources\UserResource;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $users = User::where('id', '!=', $request->user()->id)
                    ->select('id', 'name', 'username', 'email', 'image_url', 'bio')
                    ->withCount(['followers', 'followings', 'posts'])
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