<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('part_serials', function (Blueprint $table): void {
            $table->foreignId('customer_id')->nullable()->after('supplier_id')->constrained('customers')->nullOnDelete();
            $table->string('owner_name')->nullable()->after('customer_id');
            $table->string('owner_phone', 30)->nullable()->after('owner_name')->index();
            $table->foreignId('sold_order_id')->nullable()->after('owner_phone')->constrained('orders')->nullOnDelete();
            $table->timestamp('warranty_started_at')->nullable()->after('sold_order_id');
            $table->timestamp('warranty_expires_at')->nullable()->after('warranty_started_at');
        });

        // Chuyển các ticket on-site cũ sang repair_onsite trước khi mở rộng cột type
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE tickets MODIFY COLUMN type VARCHAR(30) NOT NULL DEFAULT 'repair'");
        }
        DB::table('tickets')->where('type', 'on-site')->update(['type' => 'repair_onsite']);

        Schema::table('tickets', function (Blueprint $table): void {
            $table->foreignId('part_serial_id')->nullable()->after('device_serial')->constrained('part_serials')->nullOnDelete();
            $table->boolean('warranty_verified')->default(false)->after('part_serial_id');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->decimal('base_salary', 15, 2)->default(0)->after('status');
            $table->decimal('commission_rate', 5, 2)->default(10.00)->after('base_salary');
            $table->decimal('warranty_bonus', 12, 2)->default(50000)->after('commission_rate');
        });

        Schema::create('ticket_commissions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('role', 20)->default('technician');
            $table->string('ticket_type', 30);
            $table->decimal('revenue_base', 15, 2)->default(0);
            $table->decimal('commission_rate', 5, 2)->default(0);
            $table->decimal('amount', 15, 2)->default(0);
            $table->string('period_month', 7)->index();
            $table->string('status', 20)->default('pending');
            $table->text('note')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->unique(['ticket_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_commissions');

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['base_salary', 'commission_rate', 'warranty_bonus']);
        });

        Schema::table('tickets', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('part_serial_id');
            $table->dropColumn('warranty_verified');
        });

        Schema::table('part_serials', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('customer_id');
            $table->dropConstrainedForeignId('sold_order_id');
            $table->dropColumn(['owner_name', 'owner_phone', 'warranty_started_at', 'warranty_expires_at']);
        });
    }
};
