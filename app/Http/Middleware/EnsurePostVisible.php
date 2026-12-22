<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/**
 * Profiles are private. Blocks reading, liking or commenting on a post (or a
 * comment on it) that the user isn't allowed to see. See Post::scopeVisibleTo.
 */
class EnsurePostVisible
{
    public function handle(Request $request, Closure $next)
    {
        $post = $request->route('post') ?? $request->route('comment')?->post;

        if (! $post || ! $post->isVisibleTo($request->user())) {
            return response()->json([
                'private' => true,
                'message' => 'This post is private.',
            ], 403);
        }

        return $next($request);
    }
}
