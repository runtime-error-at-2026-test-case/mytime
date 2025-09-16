<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB; // ADD THIS IMPORT
use App\Http\Controllers\CloudinaryController;
use App\Models\Post; // ADD THIS IMPORT
use Illuminate\Http\Request; // ADD THIS IMPORT

// Return a simple JSON response for the root route
Route::get('/', function () {
    return response()->json([
        'message' => 'Social Media API is running!',
        'endpoints' => [
            'POST /api/register' => 'Register a new user',
            'POST /api/login' => 'Login a user',
            'POST /api/logout' => 'Logout (requires auth token)',
            'GET /api/user' => 'Get current user (requires auth token)'
        ]
    ]);
});

// Debug route to check Cloudinary configuration - ADD THIS
Route::get('/debug-cloudinary', function () {
    try {
        // Check all Cloudinary configuration values
        $config = [
            'cloud_name' => config('cloudinary.cloud_name'),
            'api_key' => config('cloudinary.api_key'),
            'api_secret' => config('cloudinary.api_secret'),
            'url' => env('CLOUDINARY_URL'),
            'cloudinary_config' => config('cloudinary') // Get all config
        ];
        
        return response()->json($config);
    } catch (\Exception $e) {
        return response()->json(['error' => $e->getMessage()], 500);
    }
});

// Test Cloudinary upload route - CORRECTED VERSION
Route::get('/test-cloudinary-upload', function () {
    try {
        // Use the Cloudinary Facade instead of direct instantiation
        $cloudinary = \CloudinaryLabs\CloudinaryLaravel\Facades\Cloudinary::getFacadeRoot();
        
        return response()->json([
            'status' => 'Cloudinary configured successfully',
            'cloud_name' => config('cloudinary.cloud_name'),
            'api_key' => config('cloudinary.api_key')
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'error' => $e->getMessage(),
            'file' => $e->getFile(),
            'line' => $e->getLine(),
            'trace' => $e->getTraceAsString() // This will show the full error stack
        ], 500);
    }
});

Route::get('/debug-tables', function () {
    $tables = ['comments', 'likes', 'posts'];
    $results = [];
    
    foreach ($tables as $table) {
        try {
            $columns = DB::select("DESCRIBE $table"); // FIXED: Use DB facade
            $results[$table] = $columns;
        } catch (\Exception $e) {
            $results[$table] = $e->getMessage();
        }
    }
    
    return response()->json($results);
});

// ADD THIS TEST ROUTE
Route::get('/test-comment-like', function (Request $request) {
    // Test basic database connection
    try {
        DB::connection()->getPdo();
        $dbConnected = true;
    } catch (\Exception $e) {
        $dbConnected = false;
    }

    // Test basic model operations
    try {
        $post = Post::first();
        $postExists = (bool) $post;
    } catch (\Exception $e) {
        $postExists = false;
    }

    return response()->json([
        'database_connected' => $dbConnected,
        'posts_exist' => $postExists,
        'current_user' => $request->user() ? $request->user()->id : 'not logged in'
    ]);
});