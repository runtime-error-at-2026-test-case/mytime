<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use CloudinaryLabs\CloudinaryLaravel\Facades\Cloudinary;

class CloudinaryController extends Controller
{
    /**
     * Upload an image to Cloudinary and return the secure URL.
     */
    public function uploadImage(Request $request)
    {
        $request->validate([
            'image' => 'required|image|mimes:jpeg,png,jpg,gif|max:5120', // 5MB Max
        ]);

        // Upload the image to Cloudinary in the 'social_app' folder
        $uploadedFileUrl = Cloudinary::upload($request->file('image')->getRealPath(), [
            'folder' => 'social_app'
        ])->getSecurePath();

        return response()->json(['image_url' => $uploadedFileUrl], 200);
    }
}