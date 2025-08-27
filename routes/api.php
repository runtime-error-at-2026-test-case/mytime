<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\LikeController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->name('login'); // ← Added ->name('login')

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
});