<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\LikeController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\CloudinaryController;
use App\Http\Controllers\FollowController;
use App\Http\Controllers\UserController;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->name('login');

// TEMPORARY: shows the caller only their own address headers, to learn which
// header Render fills with the real visitor address. Remove after checking.
Route::get('/_addr-check', function (Request $request) {
    $h = fn ($name) => $request->headers->get($name);

    return response()->json([
        'remote_addr' => $request->server('REMOTE_ADDR'),
        'laravel_ip' => $request->ip(),
        'x_forwarded_for' => $h('X-Forwarded-For'),
        'x_real_ip' => $h('X-Real-IP'),
        'true_client_ip' => $h('True-Client-IP'),
        'cf_connecting_ip' => $h('CF-Connecting-IP'),
        'forwarded' => $h('Forwarded'),
    ]);
})->middleware('throttle:10,1');

// User profile route (public - so anyone can view profiles)
Route::get('/users/{identifier}/profile', function (Request $request, $identifier) {
    // Check if parameter is numeric (ID) or string (username)
    if (is_numeric($identifier)) {
        $user = User::findOrFail($identifier);
    } else {
        $user = User::where('username', $identifier)->firstOrFail();
    }
    
    $user->loadCount(['followers', 'followings', 'posts']);
    
    // Check if current user follows this user (if authenticated)
    // This route is outside the auth:sanctum group, so resolve the token user explicitly
    $viewer = $request->user('sanctum');
    $followStatus = $viewer ? $viewer->followStatusFor($user) : 'none';

    if ($viewer && $viewer->id === $user->id) {
        $user->makeVisible('email');
    }

    return response()->json([
        'user' => $user,
        'is_following' => $followStatus === 'accepted',
        'follow_status' => $followStatus, // none | pending | accepted
        // Profiles are private: posts only for the owner and accepted followers
        'can_view_posts' => $viewer ? $viewer->canViewPostsOf($user) : false,
    ]);
});

// Protected Routes (Require Auth Token)
Route::middleware('auth:sanctum')->group(function () {
    // Auth Routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/profile/update', [AuthController::class, 'updateProfile']);
    Route::get('/user', function (Request $request) {
        return $request->user()->makeVisible('email');
    });

    // Feed route - Instagram-like home feed
    Route::get('/feed', [PostController::class, 'feed']);

    // Explore grid - followed users' posts, or random posts if following nobody
    Route::get('/explore', [PostController::class, 'explore']);

    // Post Routes - UPDATED: Now handles image uploads directly
    Route::apiResource('/posts', PostController::class);

    // Like Routes
    Route::post('/posts/{post}/like', [LikeController::class, 'togglePostLike']);
    Route::get('/posts/{post}/likes', [LikeController::class, 'getPostLikes']);
    Route::post('/comments/{comment}/like', [LikeController::class, 'toggleCommentLike']);
    Route::get('/comments/{comment}/likes', [LikeController::class, 'getCommentLikes']);

    // Comment Routes
    Route::get('/posts/{post}/comments', [CommentController::class, 'index']);
    Route::post('/posts/{post}/comments', [CommentController::class, 'store']);
    Route::delete('/comments/{comment}', [CommentController::class, 'destroy']);
    Route::get('/user/comments', [CommentController::class, 'userComments']);
    Route::get('/users/{user}/comments', [CommentController::class, 'userCommentsById']);

    // Follow Routes
    Route::post('/users/{identifier}/follow', [FollowController::class, 'toggleFollow']);
    Route::get('/users/{identifier}/followers', [FollowController::class, 'getFollowers']);
    Route::get('/users/{identifier}/followings', [FollowController::class, 'getFollowings']);
    Route::get('/users/{identifier}/follow-status', [FollowController::class, 'checkFollowStatus']);

    // Follow requests (profiles are private, so follows must be accepted)
    Route::get('/follow-requests', [FollowController::class, 'requests']);
    Route::post('/follow-requests/{follower}/accept', [FollowController::class, 'acceptRequest'])->whereNumber('follower');
    Route::post('/follow-requests/{follower}/decline', [FollowController::class, 'declineRequest'])->whereNumber('follower');

    // Users discovery route
    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/search', [UserController::class, 'search']);
    
    // Additional user routes
    Route::get('/users/{identifier}', [UserController::class, 'show']);
    Route::get('/users/{identifier}/posts', [UserController::class, 'userPosts']);

    // Image Upload Route - KEPT FOR BACKWARD COMPATIBILITY (optional)
    // You can keep this if other parts of your app still use separate image uploads
    Route::post('/upload-image', [CloudinaryController::class, 'uploadImage']);
});