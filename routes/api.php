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

// User profile route (public - so anyone can view profiles)
Route::get('/users/{username}/profile', function (Request $request, $username) {
    $user = User::where('username', $username)
                ->withCount(['followers', 'followings', 'posts'])
                ->firstOrFail();
    
    // Check if current user follows this user (if authenticated)
    // This route is outside the auth:sanctum group, so resolve the token user explicitly
    $viewer = $request->user('sanctum');
    $isFollowing = $viewer ? $viewer->isFollowing($user) : false;

    if ($viewer && $viewer->id === $user->id) {
        $user->makeVisible('email');
    }
    
    return response()->json([
        'user' => $user,
        'is_following' => $isFollowing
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
    Route::post('/users/{userIdentifier}/follow', [FollowController::class, 'toggleFollow']);
    Route::get('/users/{userIdentifier}/followers', [FollowController::class, 'getFollowers']);
    Route::get('/users/{userIdentifier}/followings', [FollowController::class, 'getFollowings']);
    Route::get('/users/{userIdentifier}/follow-status', [FollowController::class, 'checkFollowStatus']);

    // Users discovery route
    Route::get('/users', [UserController::class, 'index']);
    
    // Additional user routes
    Route::get('/users/{user}', [UserController::class, 'show']);
    Route::get('/users/{username}/posts', [UserController::class, 'userPosts']);

    // Image Upload Route - KEPT FOR BACKWARD COMPATIBILITY (optional)
    // You can keep this if other parts of your app still use separate image uploads
    Route::post('/upload-image', [CloudinaryController::class, 'uploadImage']);
});