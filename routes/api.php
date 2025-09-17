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
    $isFollowing = false;
    if ($request->user()) {
        $isFollowing = $request->user()->isFollowing($user);
    }
    
    return response()->json([
        'user' => $user,
        'is_following' => $isFollowing
    ]);
});

// Cloudinary Debug Routes (public)
Route::get('/debug-cloudinary', function () {
    try {
        $config = [
            'cloud_name' => config('cloudinary.cloud_name'),
            'api_key' => config('cloudinary.api_key'), 
            'api_secret' => config('cloudinary.api_secret'),
            'url' => env('CLOUDINARY_URL'),
            'cloudinary_config' => config('cloudinary')
        ];
        
        return response()->json($config);
    } catch (\Exception $e) {
        return response()->json(['error' => $e->getMessage()], 500);
    }
});

Route::get('/test-cloudinary-simple', function () {
    try {
        return response()->json([
            'cloudinary_config' => config('cloudinary'),
            'env_values' => [
                'CLOUDINARY_CLOUD_NAME' => env('CLOUDINARY_CLOUD_NAME'),
                'CLOUDINARY_API_KEY' => env('CLOUDINARY_API_KEY'),
                'CLOUDINARY_API_SECRET' => env('CLOUDINARY_API_SECRET'),
                'CLOUDINARY_URL' => env('CLOUDINARY_URL')
            ]
        ]);
    } catch (\Exception $e) {
        return response()->json(['error' => $e->getMessage()], 500);
    }
});

// Protected Routes (Require Auth Token)
Route::middleware('auth:sanctum')->group(function () {
    // Auth Routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/profile/update', [AuthController::class, 'updateProfile']);
    Route::get('/user', function (Request $request) {
        return $request->user();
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