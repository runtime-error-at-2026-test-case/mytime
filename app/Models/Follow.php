<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Follow extends Model
{
    use HasFactory;

    protected $fillable = ['follower_id', 'following_id'];

    // Prevent mass assignment of timestamps
    protected $guarded = ['created_at', 'updated_at'];

    // The user who is following (follower)
    public function follower(): BelongsTo
    {
        return $this->belongsTo(User::class, 'follower_id');
    }

    // The user who is being followed (following)
    public function following(): BelongsTo
    {
        return $this->belongsTo(User::class, 'following_id');
    }

    // Scope for follows from a specific user
    public function scopeFromUser($query, $userId)
    {
        return $query->where('follower_id', $userId);
    }

    // Scope for follows to a specific user
    public function scopeToUser($query, $userId)
    {
        return $query->where('following_id', $userId);
    }

    // Get follow date in human readable format
    public function getFollowDateAttribute()
    {
        return $this->created_at->diffForHumans();
    }

    // Check if follow is recent (within 24 hours)
    public function isRecent()
    {
        return $this->created_at->gt(now()->subDay());
    }
}