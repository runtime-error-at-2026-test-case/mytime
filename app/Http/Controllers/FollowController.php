<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class FollowController extends Controller
{
    // Follow or unfollow a user - UPDATED to handle both ID and username
    public function toggleFollow($identifier, Request $request)
    {
        try {
            $currentUser = $request->user();
            
            // Check if parameter is numeric (ID) or string (username)
            if (is_numeric($identifier)) {
                $user = User::findOrFail($identifier);
            } else {
                $user = User::where('username', $identifier)->firstOrFail();
            }
            
            // Cannot follow yourself
            if ($currentUser->id === $user->id) {
                return response()->json([
                    'error' => 'Invalid action',
                    'message' => 'You cannot follow yourself'
                ], 400);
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
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'error' => 'User not found',
                'message' => 'The requested user does not exist'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Follow action failed',
                'message' => 'An error occurred while processing follow request'
            ], 500);
        }
    }

    // Get user's followers - UPDATED to handle both ID and username
    public function getFollowers($identifier, Request $request)
    {
        try {
            // Check if parameter is numeric (ID) or string (username)
            if (is_numeric($identifier)) {
                $user = User::findOrFail($identifier);
            } else {
                $user = User::where('username', $identifier)->firstOrFail();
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
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'error' => 'User not found',
                'message' => 'The requested user does not exist'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to fetch followers',
                'message' => 'An error occurred while fetching followers'
            ], 500);
        }
    }

    // Get users that a user is following - UPDATED to handle both ID and username
    public function getFollowings($identifier, Request $request)
    {
        try {
            // Check if parameter is numeric (ID) or string (username)
            if (is_numeric($identifier)) {
                $user = User::findOrFail($identifier);
            } else {
                $user = User::where('username', $identifier)->firstOrFail();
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
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'error' => 'User not found',
                'message' => 'The requested user does not exist'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to fetch followings',
                'message' => 'An error occurred while fetching followings'
            ], 500);
        }
    }

    // Check if current user follows a specific user - UPDATED to handle both ID and username
    public function checkFollowStatus($identifier, Request $request)
    {
        try {
            // Check if parameter is numeric (ID) or string (username)
            if (is_numeric($identifier)) {
                $user = User::findOrFail($identifier);
            } else {
                $user = User::where('username', $identifier)->firstOrFail();
            }
            
            $isFollowing = $request->user()->isFollowing($user);
            
            return response()->json([
                'following' => $isFollowing
            ]);
            
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'error' => 'User not found',
                'message' => 'The requested user does not exist'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to check follow status',
                'message' => 'An error occurred while checking follow status'
            ], 500);
        }
    }
}