<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\CloudinaryController; // Add this import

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