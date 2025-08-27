<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class FollowController extends Controller
{
    // Follow or unfollow a user
    public function toggleFollow($userId, Request $request)
    {
        $currentUser = $request->user();
        $userToFollow = User::findOrFail($userId);
        
        // Cannot follow yourself
        if ($currentUser->id === $userToFollow->id) {
            return response()->json(['error' => 'You cannot follow yourself'], 400);
        }

        // Check if already following
        if ($currentUser->isFollowing($userToFollow)) {
            // Unfollow
            $currentUser->followings()->detach($userToFollow->id);
            $following = false;
        } else {
            // Follow
            $currentUser->followings()->attach($userToFollow->id);
            $following = true;
        }

        // Get updated counts
        $followerCount = $userToFollow->followers()->count();
        $followingCount = $userToFollow->followings()->count();

        return response()->json([
            'following' => $following,
            'follower_count' => $followerCount,
            'following_count' => $followingCount
        ]);
    }

    // Get user's followers
    public function getFollowers($userId, Request $request)
    {
        $user = User::findOrFail($userId);
        $currentUserId = $request->user()->id;
        
        $followers = $user->followers()
            ->select('users.*')
            ->addSelect([
                'is_followed_by_auth' => function ($query) use ($currentUserId) {
                    $query->selectRaw('COUNT(*)')
                        ->from('follows')
                        ->whereColumn('follows.following_id', 'users.id')
                        ->where('follows.follower_id', $currentUserId);
                }
            ])
            ->get();

        return response()->json([
            'followers' => $followers,
            'count' => $followers->count()
        ]);
    }

    // Get users that a user is following
    public function getFollowings($userId, Request $request)
    {
        $user = User::findOrFail($userId);
        $currentUserId = $request->user()->id;
        
        $followings = $user->followings()
            ->select('users.*')
            ->addSelect([
                'is_followed_by_auth' => function ($query) use ($currentUserId) {
                    $query->selectRaw('COUNT(*)')
                        ->from('follows')
                        ->whereColumn('follows.following_id', 'users.id')
                        ->where('follows.follower_id', $currentUserId);
                }
            ])
            ->get();

        return response()->json([
            'followings' => $followings,
            'count' => $followings->count()
        ]);
    }

    // Check if current user follows a specific user
    public function checkFollowStatus($userId, Request $request)
    {
        $userToCheck = User::findOrFail($userId);
        $isFollowing = $request->user()->isFollowing($userToCheck);
        
        return response()->json([
            'following' => $isFollowing
        ]);
    }
}