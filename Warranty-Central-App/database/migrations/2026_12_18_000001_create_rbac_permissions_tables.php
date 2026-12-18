<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('code', 100)->unique();
            $table->string('name');
            $table->string('module', 60)->index();
            $table->string('description')->nullable();
            $table->timestamps();
        });

        Schema::create('user_permissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('permissions')->cascadeOnDelete();
            $table->foreignId('granted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('can_delegate')->default(false);
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'permission_id']);
        });

        Schema::create('permission_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('target_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('permissions')->cascadeOnDelete();
            $table->string('action', 30); // grant | delegate | revoke
            $table->string('note')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        // Normalize roles to only 'admin' and 'staff'
        DB::table('users')->where('email', 'dangquanghoa206@gmail.com')->update(['role' => 'admin']);
        DB::table('users')->where('role', '!=', 'admin')->update(['role' => 'staff']);
    }

    public function down(): void
    {
        Schema::dropIfExists('permission_logs');
        Schema::dropIfExists('user_permissions');
        Schema::dropIfExists('permissions');
    }
};
