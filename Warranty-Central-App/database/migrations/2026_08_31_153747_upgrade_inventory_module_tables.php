<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Create units table
        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('short_name')->nullable();
            $table->timestamps();
        });

        // 2. Create suppliers table
        Schema::create('suppliers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('contact_name')->nullable();
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->timestamps();
        });

        // 3. Update parts table
        Schema::table('parts', function (Blueprint $table) {
            $table->softDeletes();
            $table->foreignId('unit_id')->nullable()->after('category_id')->constrained()->nullOnDelete();
            $table->foreignId('supplier_id')->nullable()->after('unit_id')->constrained()->nullOnDelete();
            $table->boolean('is_active')->default(true)->after('supplier_id');
            $table->boolean('is_serialized')->default(false)->after('is_active');
        });

        // 4. Update part_warehouse
        Schema::table('part_warehouse', function (Blueprint $table) {
            $table->string('rack_location')->nullable()->after('stock');
            $table->integer('min_stock_level')->default(0)->after('rack_location');
            
            // Change cascade to restrict
            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->restrictOnDelete();
        });

        // 5. Update part_transactions
        Schema::table('part_transactions', function (Blueprint $table) {
            $table->foreignId('supplier_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
            
            // Change cascade to restrict
            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->restrictOnDelete();
        });

        // 6. Update part_ticket (Assuming it's part_ticket table from early migration)
        Schema::table('part_ticket', function (Blueprint $table) {
            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->restrictOnDelete();
        });

        // 7. Update stock_transfer_items
        Schema::table('stock_transfer_items', function (Blueprint $table) {
            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->restrictOnDelete();
        });

        // 8. Create part_serials table
        Schema::create('part_serials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('part_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_id')->nullable()->constrained()->nullOnDelete();
            $table->string('serial_number')->unique();
            $table->string('status')->default('available'); // available, in_use, defective, etc.
            $table->foreignId('ticket_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('supplier_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('part_serials');

        Schema::table('stock_transfer_items', function (Blueprint $table) {
            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->cascadeOnDelete();
        });

        Schema::table('part_ticket', function (Blueprint $table) {
            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->cascadeOnDelete();
        });

        Schema::table('part_transactions', function (Blueprint $table) {
            $table->dropForeign(['supplier_id']);
            $table->dropColumn('supplier_id');

            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->cascadeOnDelete();
        });

        Schema::table('part_warehouse', function (Blueprint $table) {
            $table->dropColumn(['rack_location', 'min_stock_level']);

            $table->dropForeign(['part_id']);
            $table->foreign('part_id')->references('id')->on('parts')->cascadeOnDelete();
        });

        Schema::table('parts', function (Blueprint $table) {
            $table->dropForeign(['unit_id']);
            $table->dropForeign(['supplier_id']);
            $table->dropColumn(['unit_id', 'supplier_id', 'is_active', 'is_serialized', 'deleted_at']);
        });

        Schema::dropIfExists('suppliers');
        Schema::dropIfExists('units');
    }
};
