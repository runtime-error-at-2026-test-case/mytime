<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Follow requests: a follow starts as "pending" until the followed user accepts it.
// Existing follows get the default "accepted", so nobody loses what they see today.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('follows', function (Blueprint $table) {
            $table->string('status', 16)->default('accepted');
            $table->index(['following_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('follows', function (Blueprint $table) {
            $table->dropIndex(['following_id', 'status']);
            $table->dropColumn('status');
        });
    }
};
