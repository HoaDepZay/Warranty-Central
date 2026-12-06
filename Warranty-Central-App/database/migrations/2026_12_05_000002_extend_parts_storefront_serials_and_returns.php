<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('parts', function (Blueprint $table): void {
            $table->string('item_type', 24)->default('component')->after('is_published');
            $table->boolean('is_sellable')->default(true)->after('item_type');
            $table->boolean('is_repairable')->default(true)->after('is_sellable');
            $table->unsignedSmallInteger('warranty_months')->nullable()->after('is_serialized');
            $table->json('specifications')->nullable()->after('description');
        });

        Schema::table('storefront_settings', function (Blueprint $table): void {
            $table->unsignedSmallInteger('return_window_days')->default(7)->after('shipping_fee');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->timestamp('completed_at')->nullable()->after('status');
        });

        Schema::table('order_details', function (Blueprint $table): void {
            $table->unsignedSmallInteger('warranty_months')->nullable()->after('sku');
        });

        Schema::create('part_serial_order_detail', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('part_serial_id')->constrained('part_serials')->restrictOnDelete();
            $table->foreignId('order_detail_id')->constrained('order_details')->restrictOnDelete();
            $table->timestamp('warranty_started_at')->nullable();
            $table->timestamp('warranty_expires_at')->nullable();
            $table->timestamp('returned_at')->nullable();
            $table->timestamps();
            $table->unique(['part_serial_id', 'order_detail_id'], 'serial_order_detail_unique');
        });

        Schema::create('storefront_returns', function (Blueprint $table): void {
            $table->id();
            $table->string('return_code', 40)->unique();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('customer_account_id')->constrained('customer_accounts')->restrictOnDelete();
            $table->string('status', 24)->default('requested');
            $table->text('reason');
            $table->text('staff_note')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->decimal('refund_amount', 12, 2)->nullable();
            $table->string('refund_method', 40)->nullable();
            $table->string('refund_reference', 120)->nullable();
            $table->foreignId('refunded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('refunded_at')->nullable();
            $table->timestamps();
            $table->index(['order_id', 'status']);
        });

        Schema::create('storefront_return_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('storefront_return_id')->constrained('storefront_returns')->cascadeOnDelete();
            $table->foreignId('order_detail_id')->constrained('order_details')->restrictOnDelete();
            $table->unsignedInteger('quantity');
            $table->unsignedInteger('quantity_received')->default(0);
            $table->unsignedInteger('quantity_restocked')->default(0);
            $table->unsignedInteger('quantity_defective')->default(0);
            $table->text('inspection_note')->nullable();
            $table->timestamps();
        });

        Schema::create('storefront_return_serials', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('storefront_return_item_id')->constrained('storefront_return_items')->cascadeOnDelete();
            $table->foreignId('part_serial_id')->constrained('part_serials')->restrictOnDelete();
            $table->string('condition', 20)->nullable();
            $table->unique(['storefront_return_item_id', 'part_serial_id'], 'return_serial_unique');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        if (DB::table('storefront_returns')->exists() || DB::table('part_serial_order_detail')->exists()) {
            throw new RuntimeException('Cannot roll back serial-sale or return history while records exist.');
        }

        Schema::dropIfExists('storefront_return_serials');
        Schema::dropIfExists('storefront_return_items');
        Schema::dropIfExists('storefront_returns');
        Schema::dropIfExists('part_serial_order_detail');

        Schema::table('order_details', function (Blueprint $table): void {
            $table->dropColumn('warranty_months');
        });
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn('completed_at');
        });
        Schema::table('storefront_settings', function (Blueprint $table): void {
            $table->dropColumn('return_window_days');
        });
        Schema::table('parts', function (Blueprint $table): void {
            $table->dropColumn(['item_type', 'is_sellable', 'is_repairable', 'warranty_months', 'specifications']);
        });
    }
};
