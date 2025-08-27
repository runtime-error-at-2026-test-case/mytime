<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class PostController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'content' => 'required|string|max:500',
            'image' => 'nullable|string',
        ]);

        // Create post associated with the authenticated user
        $post = $request->user()->posts()->create($validatedData);
    
        // Load user relationship for the response
        $post->load('user:id,name,username'); // ← MAKE SURE THIS LINE IS PRESENT

        return response()->json($post, 201); // ← Should return 201 Created, not 200 OK
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
