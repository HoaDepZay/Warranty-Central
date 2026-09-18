<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Add BEFORE INSERT trigger
        DB::unprepared("
            CREATE TRIGGER check_one_lead_per_ticket_insert
            BEFORE INSERT ON ticket_user
            FOR EACH ROW
            BEGIN
                IF NEW.role = 'lead' THEN
                    IF (SELECT COUNT(*) FROM ticket_user WHERE ticket_id = NEW.ticket_id AND role = 'lead') > 0 THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Một ticket chỉ được phép có duy nhất 1 Trưởng ticket (lead).';
                    END IF;
                END IF;
            END;
        ");

        // Add BEFORE UPDATE trigger
        DB::unprepared("
            CREATE TRIGGER check_one_lead_per_ticket_update
            BEFORE UPDATE ON ticket_user
            FOR EACH ROW
            BEGIN
                IF NEW.role = 'lead' AND OLD.role != 'lead' THEN
                    IF (SELECT COUNT(*) FROM ticket_user WHERE ticket_id = NEW.ticket_id AND role = 'lead') > 0 THEN
                        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Một ticket chỉ được phép có duy nhất 1 Trưởng ticket (lead).';
                    END IF;
                END IF;
            END;
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::unprepared("DROP TRIGGER IF EXISTS check_one_lead_per_ticket_insert");
        DB::unprepared("DROP TRIGGER IF EXISTS check_one_lead_per_ticket_update");
    }
};
