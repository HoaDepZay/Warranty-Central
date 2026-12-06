<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('part_variants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('part_id')->constrained('parts')->cascadeOnDelete();
            $table->string('sku')->unique();
            $table->string('variant_name');
            $table->json('attributes')->nullable();
            $table->decimal('price', 15, 2)->default(0);
            $table->decimal('original_price', 15, 2)->nullable();
            $table->decimal('cost_price', 15, 2)->default(0);
            $table->string('image_url')->nullable();
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_serialized')->default(false);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('part_variant_warehouse', function (Blueprint $table) {
            $table->id();
            $table->foreignId('part_variant_id')->constrained('part_variants')->cascadeOnDelete();
            $table->foreignId('warehouse_id')->constrained('warehouses')->cascadeOnDelete();
            $table->integer('stock')->default(0);
            $table->integer('min_stock_level')->default(0);
            $table->timestamps();

            $table->unique(['part_variant_id', 'warehouse_id']);
        });

        Schema::table('parts', function (Blueprint $table) {
            $table->boolean('has_variants')->default(false)->after('is_serialized');
        });

        Schema::table('order_details', function (Blueprint $table) {
            $table->foreignId('part_variant_id')->nullable()->after('part_id')->constrained('part_variants')->nullOnDelete();
            $table->string('variant_name')->nullable()->after('part_name');
        });

        Schema::table('part_transactions', function (Blueprint $table) {
            $table->foreignId('part_variant_id')->nullable()->after('part_id')->constrained('part_variants')->nullOnDelete();
        });

        Schema::table('warranty_serials', function (Blueprint $table) {
            $table->foreignId('part_variant_id')->nullable()->after('part_id')->constrained('part_variants')->nullOnDelete();
            $table->string('variant_name')->nullable()->after('device_name');
        });

        // Backfill default variant for every existing part
        $now = now();
        $parts = DB::table('parts')->whereNull('deleted_at')->get();
        foreach ($parts as $part) {
            $primaryImage = DB::table('part_images')
                ->where('part_id', $part->id)
                ->orderByDesc('is_primary')
                ->value('image_url');

            $variantId = DB::table('part_variants')->insertGetId([
                'part_id' => $part->id,
                'sku' => $part->sku,
                'variant_name' => 'Tiêu chuẩn',
                'attributes' => null,
                'price' => $part->price ?? 0,
                'original_price' => $part->original_price,
                'cost_price' => $part->cost_price ?? 0,
                'image_url' => $primaryImage,
                'is_default' => true,
                'is_active' => (bool) $part->is_active,
                'is_serialized' => (bool) ($part->is_serialized ?? false),
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $stocks = DB::table('part_warehouse')->where('part_id', $part->id)->get();
            foreach ($stocks as $st) {
                DB::table('part_variant_warehouse')->insert([
                    'part_variant_id' => $variantId,
                    'warehouse_id' => $st->warehouse_id,
                    'stock' => $st->stock,
                    'min_stock_level' => $st->min_stock_level ?? 0,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            DB::table('order_details')
                ->where('part_id', $part->id)
                ->whereNull('part_variant_id')
                ->update([
                    'part_variant_id' => $variantId,
                    'variant_name' => 'Tiêu chuẩn',
                ]);

            DB::table('warranty_serials')
                ->where('part_id', $part->id)
                ->whereNull('part_variant_id')
                ->update([
                    'part_variant_id' => $variantId,
                    'variant_name' => 'Tiêu chuẩn',
                ]);
        }
    }

    public function down(): void
    {
        Schema::table('warranty_serials', function (Blueprint $table) {
            $table->dropConstrainedForeignId('part_variant_id');
            $table->dropColumn('variant_name');
        });
        Schema::table('part_transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('part_variant_id');
        });
        Schema::table('order_details', function (Blueprint $table) {
            $table->dropConstrainedForeignId('part_variant_id');
            $table->dropColumn('variant_name');
        });
        Schema::table('parts', function (Blueprint $table) {
            $table->dropColumn('has_variants');
        });
        Schema::dropIfExists('part_variant_warehouse');
        Schema::dropIfExists('part_variants');
    }
};
