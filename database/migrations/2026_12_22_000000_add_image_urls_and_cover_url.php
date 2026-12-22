<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Adds two empty columns. Existing rows are not changed.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            // All pictures of a post, in order. image_url stays the first one.
            $table->json('image_urls')->nullable();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('cover_url')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('posts', fn (Blueprint $table) => $table->dropColumn('image_urls'));
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('cover_url'));
    }
};
