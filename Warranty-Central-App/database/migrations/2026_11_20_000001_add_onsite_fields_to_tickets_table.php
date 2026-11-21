<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('tickets', function (Blueprint $table) {
            $table->string('priority')->default('medium')->after('type');
            $table->text('onsite_address')->nullable()->after('priority');
            $table->string('payment_method')->nullable()->after('returned_at');
            $table->string('payment_status')->default('unpaid')->after('payment_method');
            $table->timestamp('paid_at')->nullable()->after('payment_status');
        });

        // Modify type enum to include on-site using raw SQL (MySQL compatible)
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE tickets MODIFY COLUMN type ENUM('warranty','repair','on-site') DEFAULT 'repair'");
    }

    public function down(): void {
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE tickets MODIFY COLUMN type ENUM('warranty','repair') DEFAULT 'repair'");
        Schema::table('tickets', function (Blueprint $table) {
            $table->dropColumn(['priority','onsite_address','payment_method','payment_status','paid_at']);
        });
    }
};
