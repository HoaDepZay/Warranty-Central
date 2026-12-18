<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            if (! Schema::hasColumn('tickets', 'source')) {
                $table->string('source', 20)->default('admin')->after('status');
            }
            if (! Schema::hasColumn('tickets', 'customer_account_id')) {
                $table->foreignId('customer_account_id')->nullable()->after('customer_id')->constrained('customer_accounts')->nullOnDelete();
            }
            if (! Schema::hasColumn('tickets', 'order_code')) {
                $table->string('order_code', 60)->nullable()->after('ticket_code')->index();
            }
            if (! Schema::hasColumn('tickets', 'issue_images')) {
                $table->json('issue_images')->nullable()->after('issue_description');
            }
        });
    }

    public function down(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            if (Schema::hasColumn('tickets', 'customer_account_id')) {
                $table->dropConstrainedForeignId('customer_account_id');
            }
            foreach (['source', 'order_code', 'issue_images'] as $col) {
                if (Schema::hasColumn('tickets', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
