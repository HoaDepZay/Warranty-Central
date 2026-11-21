<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('onsite_tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('technician_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('scheduled_date');
            $table->time('time_slot_start');
            $table->time('time_slot_end');
            $table->enum('status', ['scheduled','confirmed','rejected','in_progress','completed','cancelled'])->default('scheduled');
            $table->string('rejection_reason')->nullable();
            $table->text('note_internal')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->enum('result', ['fixed','partially_fixed','cannot_fix','follow_up_needed'])->nullable();
            $table->text('note_result')->nullable();
            $table->json('images_before')->nullable();
            $table->json('images_after')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('onsite_tasks');
    }
};
