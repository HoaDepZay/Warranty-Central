<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('parts', function (Blueprint $table) {
            $table->dropColumn('brand');
            $table->foreignId('brand_id')->nullable()->after('name')->constrained()->nullOnDelete();
            $table->foreignId('category_id')->nullable()->after('brand_id')->constrained()->nullOnDelete();
            $table->text('description')->nullable()->after('category_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('parts', function (Blueprint $table) {
            $table->string('brand')->nullable();
            $table->dropForeign(['brand_id']);
            $table->dropForeign(['category_id']);
            $table->dropColumn(['brand_id', 'category_id', 'description']);
        });
    }
};
