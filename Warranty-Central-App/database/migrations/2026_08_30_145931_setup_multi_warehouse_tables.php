<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Create warehouses table
        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('location')->nullable();
            $table->timestamps();
        });

        // 2. Create part_warehouse pivot table
        Schema::create('part_warehouse', function (Blueprint $table) {
            $table->id();
            $table->foreignId('part_id')->constrained()->cascadeOnDelete();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->integer('stock')->default(0);
            $table->timestamps();
            
            $table->unique(['part_id', 'warehouse_id']);
        });

        // 3. Update parts table (add brand, drop stock and min_stock_level)
        // Wait, min_stock_level might be useful globally or per warehouse. 
        // Let's keep min_stock_level on parts globally.
        Schema::table('parts', function (Blueprint $table) {
            $table->string('brand')->after('name')->nullable();
            $table->dropColumn('stock');
        });

        // 4. Update part_transactions table
        // Change enum is tricky, let's just change the column type to string for 'type'
        Schema::table('part_transactions', function (Blueprint $table) {
            // Because changing enum to string in some DBs is hard, let's just add the columns
            $table->foreignId('warehouse_id')->nullable()->after('part_id')->constrained()->nullOnDelete();
            $table->foreignId('to_warehouse_id')->nullable()->after('warehouse_id')->constrained('warehouses')->nullOnDelete();
        });
        
        // We alter the type column to string to allow 'transfer'
        DB::statement("ALTER TABLE part_transactions MODIFY COLUMN type VARCHAR(255) NOT NULL COMMENT 'in, out, adjustment, transfer'");
    }

    public function down(): void
    {
        Schema::table('part_transactions', function (Blueprint $table) {
            $table->dropForeign(['warehouse_id']);
            $table->dropForeign(['to_warehouse_id']);
            $table->dropColumn(['warehouse_id', 'to_warehouse_id']);
        });

        Schema::table('parts', function (Blueprint $table) {
            $table->dropColumn('brand');
            $table->integer('stock')->default(0);
        });

        Schema::dropIfExists('part_warehouse');
        Schema::dropIfExists('warehouses');
    }
};
