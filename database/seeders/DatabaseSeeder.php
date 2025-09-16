<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str; // ADD THIS IMPORT
use App\Models\User;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Create a test user
        User::create([
            'name' => 'Test User',
            'username' => 'testuser',
            'email' => 'test@example.com',
            'email_verified_at' => now(),
            'password' => Hash::make('password'),
            'remember_token' => Str::random(10), // FIXED: Now Str is imported
            'bio' => 'This is a test user bio',
            'image_url' => null,
        ]);

        // You can add more users or use factories here
        // User::factory(10)->create();
    }
}