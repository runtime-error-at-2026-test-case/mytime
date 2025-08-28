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
    Route::post('/posts/{post}/like', [LikeController::class, 'toggleLike']);
    Route::get('/posts/{post}/likes', [LikeController::class, 'getPostLikes']);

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