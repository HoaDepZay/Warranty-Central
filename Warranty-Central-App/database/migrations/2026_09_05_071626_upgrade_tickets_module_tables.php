<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Modify tickets table
        Schema::table('tickets', function (Blueprint $table) {
            // Drop old columns if needed (e.g. technician_id)
            $table->dropForeign(['technician_id']);
            $table->dropColumn('technician_id');

            // Add new columns
            $table->enum('type', ['warranty', 'repair'])->default('repair')->after('customer_id');
            $table->string('device_name')->after('type');
            $table->string('device_serial')->nullable()->after('device_name');
            $table->text('condition_received')->nullable()->after('device_serial');
            $table->json('received_images')->nullable()->after('condition_received');
            $table->json('completed_images')->nullable()->after('received_images');
            
            $table->decimal('estimated_cost', 12, 2)->default(0)->after('status');
            $table->decimal('service_fee', 12, 2)->default(0)->after('estimated_cost');
            $table->decimal('actual_cost', 12, 2)->default(0)->after('service_fee');
            
            $table->timestamp('completed_at')->nullable()->after('actual_cost');
            $table->timestamp('returned_at')->nullable()->after('completed_at');
        });

        // Alter status column (DB facade might be needed for ENUM change, or simple string change)
        // Since sqlite doesn't support changing ENUM easily via Blueprint, we can just use string 
        // But we are using MySQL, so we can run a raw statement to change the enum
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE tickets MODIFY COLUMN status ENUM('pending', 'diagnosing', 'waiting_for_parts', 'repairing', 'testing', 'completed', 'returned', 'cancelled') DEFAULT 'pending'");

        // 2. Create ticket_user (Many-to-Many for multiple technicians)
        Schema::create('ticket_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role')->default('technician'); // lead, assistant, technician
            $table->timestamps();
        });

        // 3. Create ticket_messages (For Real-time Chat)
        Schema::create('ticket_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('message');
            $table->json('attachments')->nullable();
            $table->timestamps();
        });

        // 4. Create ticket_logs (For System Tracking)
        Schema::create('ticket_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action'); // e.g., 'status_changed', 'part_added'
            $table->text('note')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_logs');
        Schema::dropIfExists('ticket_messages');
        Schema::dropIfExists('ticket_user');

        \Illuminate\Support\Facades\DB::statement("ALTER TABLE tickets MODIFY COLUMN status VARCHAR(255) DEFAULT 'pending'");
        
        Schema::table('tickets', function (Blueprint $table) {
            $table->foreignId('technician_id')->nullable()->constrained('users')->nullOnDelete();
            
            $table->dropColumn([
                'type', 'device_name', 'device_serial', 'condition_received', 
                'received_images', 'completed_images', 'estimated_cost', 
                'service_fee', 'actual_cost', 'completed_at', 'returned_at'
            ]);
        });
    }
};
