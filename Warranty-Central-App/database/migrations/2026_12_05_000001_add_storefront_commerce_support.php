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
            $table->boolean('is_published')->default(false)->after('is_active');
        });

        Schema::create('customer_accounts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('customer_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('email')->unique();
            $table->string('password');
            $table->string('remember_token', 100)->nullable();
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamps();
        });

        Schema::create('storefront_settings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('online_warehouse_id')->nullable()->constrained('warehouses')->nullOnDelete();
            $table->decimal('shipping_fee', 12, 2)->default(0);
            $table->string('bank_name')->nullable();
            $table->string('bank_account_name')->nullable();
            $table->string('bank_account_number')->nullable();
            $table->timestamps();
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropForeign(['user_id']);
            $table->foreignId('user_id')->nullable()->change();
            $table->foreign('user_id')->references('id')->on('users')->nullOnDelete();
            $table->string('channel', 20)->default('pos')->after('order_code');
            $table->string('payment_method', 30)->nullable()->after('status');
            $table->string('payment_status', 30)->nullable()->after('payment_method');
            $table->decimal('shipping_fee', 12, 2)->default(0)->after('total_amount');
            $table->string('shipping_name')->nullable()->after('address');
            $table->string('shipping_phone', 30)->nullable()->after('shipping_name');
            $table->string('shipping_email')->nullable()->after('shipping_phone');
            $table->index(['channel', 'status']);
        });

        DB::statement("ALTER TABLE orders MODIFY COLUMN status VARCHAR(32) DEFAULT 'completed'");

        Schema::table('order_details', function (Blueprint $table): void {
            $table->string('part_name')->nullable()->after('part_id');
            $table->string('sku')->nullable()->after('part_name');
        });

        DB::statement('UPDATE order_details d INNER JOIN parts p ON p.id = d.part_id SET d.part_name = p.name, d.sku = p.sku');


        Schema::table('part_transactions', function (Blueprint $table): void {
            $table->dropForeign(['user_id']);
            $table->foreignId('user_id')->nullable()->change();
            $table->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::create('personal_access_tokens', function (Blueprint $table): void {
            $table->id();
            $table->morphs('tokenable');
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });

        $warehouseId = DB::table('warehouses')->orderBy('id')->value('id');
        if ($warehouseId) {
            DB::table('storefront_settings')->insert([
                'online_warehouse_id' => $warehouseId,
                'shipping_fee' => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        if (DB::table('orders')->where('channel', 'website')->exists()
            || DB::table('part_transactions')->whereNull('user_id')->exists()) {
            throw new \RuntimeException('Cannot roll back storefront schema while website orders or anonymous stock transactions exist.');
        }

        Schema::dropIfExists('personal_access_tokens');

        Schema::table('part_transactions', function (Blueprint $table): void {
            $table->dropForeign(['user_id']);
            $table->foreignId('user_id')->nullable(false)->change();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::table('order_details', function (Blueprint $table): void {
            $table->dropColumn(['part_name', 'sku']);
        });

        DB::statement("UPDATE orders SET status = 'pending' WHERE status IN ('processing', 'shipped')");
        DB::statement("ALTER TABLE orders MODIFY COLUMN status ENUM('pending', 'completed', 'cancelled') DEFAULT 'completed'");

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex(['channel', 'status']);
            $table->dropForeign(['user_id']);
            $table->dropColumn([
                'channel', 'payment_method', 'payment_status', 'shipping_fee',
                'shipping_name', 'shipping_phone', 'shipping_email',
            ]);
            $table->foreignId('user_id')->nullable(false)->change();
            $table->foreign('user_id')->references('id')->on('users');
        });

        Schema::dropIfExists('storefront_settings');
        Schema::dropIfExists('customer_accounts');

        Schema::table('parts', function (Blueprint $table): void {
            $table->dropColumn('is_published');
        });
    }
};
