<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Exception;
use Cloudinary\Cloudinary;
use Cloudinary\Configuration\Configuration;

class CloudinaryController extends Controller
{
    public function uploadImage(Request $request)
    {
        try {
            $request->validate([
                'image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            ]);

            $file = $request->file('image');

            $configuration = new Configuration();
            $configuration->cloud->cloudName = config('cloudinary.cloud_name');
            $configuration->cloud->apiKey = config('cloudinary.api_key');
            $configuration->cloud->apiSecret = config('cloudinary.api_secret');
            $configuration->url->secure = true;

            $cloudinary = new Cloudinary($configuration);

            $uploadResult = $cloudinary->uploadApi()->upload(
                $file->getRealPath(),
                [
                    'folder' => 'social_app',
                    'public_id' => 'img_' . time() . '_' . uniqid(),
                    'overwrite' => true,
                    'resource_type' => 'image'
                ]
            );

            return response()->json([
                'success' => true,
                'image_url' => $uploadResult['secure_url'],
                'public_id' => $uploadResult['public_id']
            ], 200);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'error' => 'Validation failed',
                'messages' => $e->errors()
            ], 422);
            
        } catch (Exception $e) {
            Log::error('Cloudinary upload failed: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'error' => 'Upload failed',
                'message' => 'Please check your Cloudinary configuration'
            ], 500);
        }
    }

    // REMOVED: testConfig method (security risk)
}