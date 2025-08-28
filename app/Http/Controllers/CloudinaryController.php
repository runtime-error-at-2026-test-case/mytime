<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log; // Add this import
use Exception;
use Cloudinary\Cloudinary;
use Cloudinary\Configuration\Configuration;

class CloudinaryController extends Controller
{
    /**
     * Upload an image to Cloudinary using core SDK and return the secure URL.
     */
    public function uploadImage(Request $request)
    {
        try {
            // Validate the request
            $request->validate([
                'image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120', // 5MB Max
            ]);

            // Get the file
            $file = $request->file('image');

            // Configure Cloudinary using core SDK
            $configuration = new Configuration();
            $configuration->cloud->cloudName = config('cloudinary.cloud_name');
            $configuration->cloud->apiKey = config('cloudinary.api_key');
            $configuration->cloud->apiSecret = config('cloudinary.api_secret');
            $configuration->url->secure = true;

            $cloudinary = new Cloudinary($configuration);

            // Upload the image
            $uploadResult = $cloudinary->uploadApi()->upload(
                $file->getRealPath(),
                [
                    'folder' => 'social_app',
                    'public_id' => 'img_' . time() . '_' . uniqid(),
                    'overwrite' => true,
                    'resource_type' => 'image'
                ]
            );

            // Get the secure URL
            $uploadedFileUrl = $uploadResult['secure_url'];

            return response()->json([
                'success' => true,
                'image_url' => $uploadedFileUrl,
                'public_id' => $uploadResult['public_id']
            ], 200);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            // Validation errors
            return response()->json([
                'success' => false,
                'error' => 'Validation failed',
                'messages' => $e->errors()
            ], 422);
            
        } catch (Exception $e) {
            // Log the full error - FIXED SYNTAX
            Log::error('Cloudinary upload failed', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'error' => 'Upload failed',
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ], 500);
        }
    }

    /**
     * Test method to verify Cloudinary configuration
     */
    public function testConfig(Request $request)
    {
        try {
            $config = [
                'cloud_name' => config('cloudinary.cloud_name'),
                'api_key' => config('cloudinary.api_key'),
                'api_secret' => config('cloudinary.api_secret') ? '***SET***' : 'NULL',
                'env_cloud_name' => env('CLOUDINARY_CLOUD_NAME'),
                'env_api_key' => env('CLOUDINARY_API_KEY'),
                'env_api_secret' => env('CLOUDINARY_API_SECRET') ? '***SET***' : 'NULL'
            ];

            return response()->json([
                'success' => true,
                'config' => $config,
                'message' => 'Configuration loaded successfully'
            ]);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage()
            ], 500);
        }
    }
}