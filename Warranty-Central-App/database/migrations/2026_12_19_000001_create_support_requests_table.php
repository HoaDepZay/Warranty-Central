<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('support_requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_code', 30)->unique();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('customer_account_id')->nullable()->constrained('customer_accounts')->nullOnDelete();
            $table->string('customer_name');
            $table->string('customer_phone', 30);
            $table->string('customer_email')->nullable();
            $table->string('category', 50)->default('other');
            $table->string('subject')->nullable();
            $table->string('order_code', 60)->nullable();
            $table->string('device_name')->nullable();
            $table->string('device_serial', 120)->nullable();
            $table->string('service_mode', 20)->nullable();
            $table->string('onsite_address', 500)->nullable();
            $table->dateTime('customer_desired_datetime')->nullable();
            $table->text('description');
            $table->string('status', 30)->default('pending');
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->text('staff_reply')->nullable();
            $table->text('internal_note')->nullable();
            $table->foreignId('converted_ticket_id')->nullable()->constrained('tickets')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'category']);
            $table->index('customer_phone');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('support_requests');
    }
};
