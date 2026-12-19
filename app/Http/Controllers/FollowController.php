<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FollowController extends Controller
{
    // Follow requests waiting for the logged-in user's answer
    public function requests(Request $request)
    {
        $requests = $request->user()->pendingFollowers()
            ->select('users.id', 'users.name', 'users.username', 'users.image_url', 'users.bio')
            ->orderByPivot('created_at', 'desc')
            ->get()
            ->map(fn ($u) => [
                'id' => $u->id,
                'name' => $u->name,
                'username' => $u->username,
                'image_url' => $u->image_url,
                'bio' => $u->bio,
                'requested_at' => $u->pivot->created_at,
            ]);

        return response()->json(['requests' => $requests, 'count' => $requests->count()]);
    }

    // Accept the request $followerId sent to the logged-in user
    public function acceptRequest($followerId, Request $request)
    {
        $updated = DB::table('follows')
            ->where('follower_id', $followerId)
            ->where('following_id', $request->user()->id)
            ->where('status', 'pending')
            ->update(['status' => 'accepted', 'updated_at' => now()]);

        if (!$updated) {
            return response()->json(['message' => 'Follow request not found'], 404);
        }

        return response()->json(['status' => 'accepted']);
    }

    // Decline (delete) the request $followerId sent to the logged-in user
    public function declineRequest($followerId, Request $request)
    {
        $deleted = DB::table('follows')
            ->where('follower_id', $followerId)
            ->where('following_id', $request->user()->id)
            ->where('status', 'pending')
            ->delete();

        if (!$deleted) {
            return response()->json(['message' => 'Follow request not found'], 404);
        }

        return response()->json(['status' => 'declined']);
    }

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

            // Profiles are private: following someone sends a request they must accept.
            // Pressing the button again unfollows, or cancels a request still waiting.
            $existing = DB::table('follows')
                ->where('follower_id', $currentUser->id)
                ->where('following_id', $user->id);

            if ($existing->exists()) {
                $existing->delete();
                $status = 'none';
            } else {
                DB::table('follows')->insert([
                    'follower_id' => $currentUser->id,
                    'following_id' => $user->id,
                    'status' => 'pending',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $status = 'pending';
            }

            // Get updated counts - refresh the user model to get fresh counts
            $user->loadCount(['followers', 'followings']);

            return response()->json([
                'following' => $status === 'accepted',
                'status' => $status,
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
                ->withExists([
                    'followers as is_followed_by_auth' => fn ($query) => $query->where('follower_id', $currentUserId),
                    'pendingFollowers as is_requested_by_auth' => fn ($query) => $query->where('follower_id', $currentUserId),
                ])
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
                ->withExists([
                    'followers as is_followed_by_auth' => fn ($query) => $query->where('follower_id', $currentUserId),
                    'pendingFollowers as is_requested_by_auth' => fn ($query) => $query->where('follower_id', $currentUserId),
                ])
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
            
            $status = $request->user()->followStatusFor($user);

            return response()->json([
                'following' => $status === 'accepted',
                'status' => $status,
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