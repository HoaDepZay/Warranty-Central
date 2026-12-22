<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            if (! Schema::hasColumn('tickets', 'completion_media_url')) {
                $table->string('completion_media_url', 1000)->nullable()->after('completed_images');
            }
            if (! Schema::hasColumn('tickets', 'return_method')) {
                $table->string('return_method', 30)->nullable()->after('returned_at');
            }
            if (! Schema::hasColumn('tickets', 'return_scheduled_at')) {
                $table->dateTime('return_scheduled_at')->nullable()->after('return_method');
            }
            if (! Schema::hasColumn('tickets', 'return_address')) {
                $table->string('return_address', 500)->nullable()->after('return_scheduled_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            $table->dropColumn(['completion_media_url', 'return_method', 'return_scheduled_at', 'return_address']);
        });
    }
};
