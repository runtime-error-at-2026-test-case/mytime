<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class FollowController extends Controller
{
    // Follow or unfollow a user - UPDATED to handle both ID and username
    public function toggleFollow($userIdentifier, Request $request)
    {
        $currentUser = $request->user();
        
        // Check if parameter is numeric (ID) or string (username)
        if (is_numeric($userIdentifier)) {
            $user = User::findOrFail($userIdentifier);
        } else {
            $user = User::where('username', $userIdentifier)->firstOrFail();
        }
        
        // Cannot follow yourself
        if ($currentUser->id === $user->id) {
            return response()->json(['error' => 'You cannot follow yourself'], 400);
        }

        // Check if already following using toggle for better performance
        $currentUser->followings()->toggle($user->id);
        
        // Check the current status after toggling
        $isFollowing = $currentUser->followings()->where('following_id', $user->id)->exists();

        // Get updated counts - refresh the user model to get fresh counts
        $user->loadCount(['followers', 'followings']);

        return response()->json([
            'following' => $isFollowing,
            'follower_count' => $user->followers_count,
            'following_count' => $user->followings_count
        ]);
    }

    // Get user's followers - UPDATED to handle both ID and username
    public function getFollowers($userIdentifier, Request $request)
    {
        // Check if parameter is numeric (ID) or string (username)
        if (is_numeric($userIdentifier)) {
            $user = User::findOrFail($userIdentifier);
        } else {
            $user = User::where('username', $userIdentifier)->firstOrFail();
        }
        
        $currentUserId = $request->user()->id;
        
        $followers = $user->followers()
            ->select('users.id', 'users.name', 'users.username', 'users.image_url as avatar', 'users.bio')
            ->withExists(['followers as is_followed_by_auth' => function ($query) use ($currentUserId) {
                $query->where('follower_id', $currentUserId);
            }])
            ->get();

        return response()->json([
            'followers' => $followers,
            'count' => $user->followers()->count()
        ]);
    }

    // Get users that a user is following - UPDATED to handle both ID and username
    public function getFollowings($userIdentifier, Request $request)
    {
        // Check if parameter is numeric (ID) or string (username)
        if (is_numeric($userIdentifier)) {
            $user = User::findOrFail($userIdentifier);
        } else {
            $user = User::where('username', $userIdentifier)->firstOrFail();
        }
        
        $currentUserId = $request->user()->id;
        
        $followings = $user->followings()
            ->select('users.id', 'users.name', 'users.username', 'users.image_url as avatar', 'users.bio')
            ->withExists(['followers as is_followed_by_auth' => function ($query) use ($currentUserId) {
                $query->where('follower_id', $currentUserId);
            }])
            ->get();

        return response()->json([
            'followings' => $followings,
            'count' => $user->followings()->count()
        ]);
    }

    // Check if current user follows a specific user - UPDATED to handle both ID and username
    public function checkFollowStatus($userIdentifier, Request $request)
    {
        // Check if parameter is numeric (ID) or string (username)
        if (is_numeric($userIdentifier)) {
            $user = User::findOrFail($userIdentifier);
        } else {
            $user = User::where('username', $userIdentifier)->firstOrFail();
        }
        
        $isFollowing = $request->user()->isFollowing($user);
        
        return response()->json([
            'following' => $isFollowing
        ]);
    }
}