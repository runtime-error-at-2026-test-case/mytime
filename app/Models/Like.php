<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Like extends Model
{
    use HasFactory;

    protected $fillable = ['user_id'];

    // A like belongs to a user
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Polymorphic relationship: the like can belong to a Post, Comment, etc.
    public function likeable()
    {
        return $this->morphTo();
    }
}