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
            $table->decimal('cost_price', 15, 2)->after('price')->default(0)->comment('Giá vốn nhập vào');
            $table->integer('min_stock_level')->after('stock')->default(5)->comment('Mức tồn kho tối thiểu để cảnh báo');
            $table->string('image_url')->after('name')->nullable()->comment('Link ảnh CDN/MinIO');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('parts', function (Blueprint $table) {
            $table->dropColumn(['cost_price', 'min_stock_level', 'image_url']);
        });
    }
};
