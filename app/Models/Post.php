<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Post extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'content',
        'image_url'
    ];

    protected static function booted(): void
    {
        // Likes are polymorphic, so the DB cascade can't remove them.
        static::deleting(function (Post $post) {
            Like::where('likeable_type', Comment::class)
                ->whereIn('likeable_id', $post->comments()->pluck('id'))
                ->delete();
            $post->likes()->delete();
        });
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get all of the post's likes (POLYMORPHIC).
     */
    public function likes()
    {
        return $this->morphMany(Like::class, 'likeable');
    }

    /**
     * Get all of the post's comments.
     */
    public function comments()
    {
        return $this->hasMany(Comment::class);
    }


    // A post has top-level comments (no parent)
    public function topLevelComments()
    {
        return $this->hasMany(Comment::class)->whereNull('parent_id');
    }

    // Scope for posts with images
    public function scopeWithImages($query)
    {
        return $query->whereNotNull('image_url');
    }

    // Scope for text-only posts
    public function scopeTextOnly($query)
    {
        return $query->whereNull('image_url');
    }

    // Check if post has image
    public function hasImage()
    {
        return !is_null($this->image_url);
    }

    // Get time since posted (human readable)
    public function getTimeAgoAttribute()
    {
        return $this->created_at->diffForHumans();
    }
}