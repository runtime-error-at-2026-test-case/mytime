<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Comment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 
        'post_id', 
        'content', 
        'parent_id',
        'image_url'
    ];

    protected static function booted(): void
    {
        // Replies are removed by the DB cascade, but their polymorphic likes are not.
        static::deleting(function (Comment $comment) {
            $ids = [$comment->id];
            $frontier = [$comment->id];
            while ($frontier) {
                $frontier = Comment::whereIn('parent_id', $frontier)->pluck('id')->all();
                $ids = array_merge($ids, $frontier);
            }
            Like::where('likeable_type', Comment::class)
                ->whereIn('likeable_id', $ids)
                ->delete();
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    // A comment can have likes (POLYMORPHIC)
    public function likes(): MorphMany
    {
        return $this->morphMany(Like::class, 'likeable');
    }

    // A comment can have parent (for replies)
    public function parent(): BelongsTo
    {
        return $this->belongsTo(Comment::class, 'parent_id');
    }

    // A comment can have replies
    public function replies(): HasMany
    {
        return $this->hasMany(Comment::class, 'parent_id');
    }

    // Check if comment is a reply
    public function isReply()
    {
        return !is_null($this->parent_id);
    }

    // Check if comment has replies
    public function hasReplies()
    {
        return $this->replies()->exists();
    }

    // Scope for top-level comments (no parent)
    public function scopeTopLevel($query)
    {
        return $query->whereNull('parent_id');
    }

    // Scope for replies
    public function scopeReplies($query)
    {
        return $query->whereNotNull('parent_id');
    }

    // Load nested replies recursively
    public function loadNestedReplies($depth = 3)
    {
        if ($depth <= 0) return $this;
        
        $this->load(['replies.user', 'replies' => function ($query) use ($depth) {
            $query->withCount(['likes', 'replies']);
            if ($depth > 1) {
                $query->with(['replies' => function ($q) use ($depth) {
                    $q->with('user')->withCount(['likes', 'replies']);
                }]);
            }
        }]);

        return $this;
    }
}