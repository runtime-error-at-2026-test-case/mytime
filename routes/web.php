<?php

use Illuminate\Support\Facades\Route;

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

