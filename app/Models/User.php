<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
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
        'cover_url',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'email', // private: only shown to the owner via makeVisible('email')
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
    // Only accepted follows count as following; pending ones are requests.
    public function followings()
    {
        return $this->belongsToMany(User::class, 'follows', 'follower_id', 'following_id')
                    ->wherePivot('status', 'accepted')
                    ->withTimestamps();
    }

    public function followers()
    {
        return $this->belongsToMany(User::class, 'follows', 'following_id', 'follower_id')
                    ->wherePivot('status', 'accepted')
                    ->withTimestamps();
    }

    // People who asked to follow this user and are waiting for an answer
    public function pendingFollowers()
    {
        return $this->belongsToMany(User::class, 'follows', 'following_id', 'follower_id')
                    ->wherePivot('status', 'pending')
                    ->withTimestamps();
    }

    // 'none', 'pending' or 'accepted': this user's follow towards $user
    public function followStatusFor(User $user): string
    {
        return DB::table('follows')
            ->where('follower_id', $this->id)
            ->where('following_id', $user->id)
            ->value('status') ?? 'none';
    }

    // Profiles are private: posts are visible to the owner and accepted followers
    public function canViewPostsOf(User $owner): bool
    {
        return $this->id === $owner->id || $this->isFollowing($owner);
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