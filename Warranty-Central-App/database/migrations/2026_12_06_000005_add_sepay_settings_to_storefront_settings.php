<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('storefront_settings', function (Blueprint $table) {
            $table->string('sepay_bank_code', 30)->nullable()->after('bank_name');
            $table->string('sepay_api_key', 255)->nullable()->after('bank_account_number');
            $table->boolean('sepay_enabled')->default(false)->after('sepay_api_key');
        });
    }

    public function down(): void
    {
        Schema::table('storefront_settings', function (Blueprint $table) {
            $table->dropColumn(['sepay_bank_code', 'sepay_api_key', 'sepay_enabled']);
        });
    }
};
