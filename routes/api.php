<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\LikeController;
use App\Http\Controllers\CommentController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->name('login');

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

    // Comment Routes
    Route::get('/posts/{post}/comments', [CommentController::class, 'index']);
    Route::post('/posts/{post}/comments', [CommentController::class, 'store']);
    Route::put('/comments/{comment}', [CommentController::class, 'update']);
    Route::delete('/comments/{comment}', [CommentController::class, 'destroy']);

    // Like Routes - Match your controller methods
    Route::post('/posts/{post}/like', [LikeController::class, 'togglePostLike']);
    Route::post('/comments/{comment}/like', [LikeController::class, 'toggleCommentLike']);
    Route::get('/posts/{post}/likes', [LikeController::class, 'getPostLikes']);
    Route::get('/comments/{comment}/likes', [LikeController::class, 'getCommentLikes']);

    // Comment Reply Routes
    Route::get('/comments/{comment}/replies', [CommentController::class, 'getReplies']);
});