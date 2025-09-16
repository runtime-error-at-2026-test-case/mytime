<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'bio',
        'image_url',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
    ];

    // Relationships
    public function posts()
    {
        return $this->hasMany(Post::class);
    }

    public function comments()
    {
        return $this->hasMany(Comment::class);
    }

    public function likes()
    {
        return $this->hasMany(Like::class);
    }

    // Follow relationships - using 'follows' table
    public function followings()
    {
        return $this->belongsToMany(User::class, 'follows', 'follower_id', 'following_id')
                    ->withTimestamps();
    }

    public function followers()
    {
        return $this->belongsToMany(User::class, 'follows', 'following_id', 'follower_id')
                    ->withTimestamps();
    }

    // Follow checks
    public function isFollowing(User $user): bool
    {
        return $this->followings()->where('following_id', $user->id)->exists();
    }

    public function isFollowedBy(User $user): bool
    {
        return $this->followers()->where('follower_id', $user->id)->exists();
    }

    // Accessors for convenience
    public function getAvatarAttribute()
    {
        return $this->image_url;
    }

    public function getPostsCountAttribute(): int
    {
        return $this->posts()->count();
    }

    public function getFollowersCountAttribute(): int
    {
        return $this->followers()->count();
    }

    public function getFollowingsCountAttribute(): int
    {
        return $this->followings()->count();
    }

    // Scopes
    public function scopeSearch($query, string $search)
    {
        return $query->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
    }

    public function scopeNotFollowing($query, int $userId)
    {
        return $query->whereDoesntHave('followers', function ($q) use ($userId) {
            $q->where('follower_id', $userId);
        })->where('id', '!=', $userId);
    }

    // For route model binding using username
    public function getRouteKeyName()
    {
        return 'username';
    }

    // Feed posts from users you follow
    public function feedPosts()
    {
        $followingIds = $this->followings()->pluck('following_id');
        
        return Post::whereIn('user_id', $followingIds)
                  ->orWhere('user_id', $this->id)
                  ->with(['user', 'likes', 'comments'])
                  ->withCount(['likes', 'comments'])
                  ->latest();
    }
}