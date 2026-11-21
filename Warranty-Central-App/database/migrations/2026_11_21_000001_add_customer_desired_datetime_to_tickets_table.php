<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('tickets', function (Blueprint $table) {
            $table->date('customer_desired_date')->nullable()->after('onsite_address');
            $table->string('customer_desired_time_start', 10)->nullable()->after('customer_desired_date');
            $table->string('customer_desired_time_end', 10)->nullable()->after('customer_desired_time_start');
        });
    }

    public function down(): void {
        Schema::table('tickets', function (Blueprint $table) {
            $table->dropColumn([
                'customer_desired_date',
                'customer_desired_time_start',
                'customer_desired_time_end',
            ]);
        });
    }
};
