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

    public function search(Request $request)
    {
        try {
            $request->validate([
                'q' => 'required|string|min:2|max:100'
            ]);

            $query = $request->q;
            
            $users = User::where('id', '!=', $request->user()->id)
                        ->where(function ($q) use ($query) {
                            $q->where('name', 'like', "%{$query}%")
                              ->orWhere('username', 'like', "%{$query}%")
                              ->orWhere('bio', 'like', "%{$query}%");
                        })
                        ->select('id', 'name', 'username', 'image_url', 'bio')
                        ->withCount(['followers', 'followings', 'posts'])
                        ->get();

            return response()->json([
                'query' => $query,
                'results' => $users,
                'count' => $users->count()
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'messages' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Search failed',
                'message' => 'An error occurred during search'
            ], 500);
        }
    }

    public function show($identifier)
    {
        // Check if parameter is numeric (ID) or string (username)
        if (is_numeric($identifier)) {
            $user = User::findOrFail($identifier);
        } else {
            $user = User::where('username', $identifier)->firstOrFail();
        }

        return response()->json([
            'user' => $user,
            'followers_count' => $user->followers()->count(),
            'following_count' => $user->followings()->count(),
            'posts_count' => $user->posts()->count()
        ]);
    }

    public function userPosts($identifier)
    {
        // Check if parameter is numeric (ID) or string (username)
        if (is_numeric($identifier)) {
            $user = User::findOrFail($identifier);
        } else {
            $user = User::where('username', $identifier)->firstOrFail();
        }
    
        $posts = Post::where('user_id', $user->id)
                    ->with(['user:id,name,username,image_url'])
                    ->withCount(['likes', 'comments'])
                    ->latest()
                    ->get();
    
        return response()->json($posts);
    }
}