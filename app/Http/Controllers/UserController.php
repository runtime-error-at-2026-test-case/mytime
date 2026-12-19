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
                    ->withExists([
                    'followers as is_followed_by_auth' => fn ($query) => $query->where('follower_id', $currentUserId),
                    'pendingFollowers as is_requested_by_auth' => fn ($query) => $query->where('follower_id', $currentUserId),
                ])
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

    public function userPosts($identifier, Request $request)
    {
        // Check if parameter is numeric (ID) or string (username)
        if (is_numeric($identifier)) {
            $user = User::findOrFail($identifier);
        } else {
            $user = User::where('username', $identifier)->firstOrFail();
        }

        // Profiles are private: only the owner and accepted followers see posts
        if (!$request->user()->canViewPostsOf($user)) {
            return response()->json([
                'private' => true,
                'message' => 'This profile is private.',
            ], 403);
        }

        $posts = Post::where('user_id', $user->id)
                    ->with(['user:id,name,username,image_url'])
                    ->withCount(['likes', 'comments'])
                    ->latest()
                    ->get();
    
        return response()->json($posts);
    }
}