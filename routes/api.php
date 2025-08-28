<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\LikeController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\CloudinaryController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->name('login'); // Added ->name('login') to fix the earlier exception

// Protected Routes (Require Auth Token)
Route::middleware('auth:sanctum')->group(function () {
    // Auth Routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/profile/update', [AuthController::class, 'updateProfile']);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // Post Routes
    Route::apiResource('/posts', PostController::class);

    // Like Routes
    // Like Routes - Polymorphic (Posts & Comments)
    Route::post('/posts/{post}/like', [LikeController::class, 'togglePostLike']);
    Route::get('/posts/{post}/likes', [LikeController::class, 'getPostLikes']);
    Route::post('/comments/{comment}/like', [LikeController::class, 'toggleCommentLike']);
    Route::get('/comments/{comment}/likes', [LikeController::class, 'getCommentLikes']);

    // --- COMMENT ROUTES (ADD THESE LINES) --- //
    // Get all comments for a specific post
    Route::get('/posts/{post}/comments', [CommentController::class, 'index']);
    // Create a new comment on a post
    Route::post('/posts/{post}/comments', [CommentController::class, 'store']);
    // Delete one of your own comments
    Route::delete('/comments/{comment}', [CommentController::class, 'destroy']);
    // --- END COMMENT ROUTES --- //

    // Image Upload Route
    Route::post('/upload-image', [CloudinaryController::class, 'uploadImage']);
});

// Add these test routes at the BOTTOM of routes/api.php
// Cloudinary Debug Routes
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