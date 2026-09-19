<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Http\Request;
use App\Models\User;

class TestStore extends Command
{
    protected $signature = 'test:store';
    protected $description = 'Test TicketController store';

    public function handle()
    {
        try {
            $request = Request::create('/tickets', 'POST', [
                'type' => 'repair',
                'customer_id' => 1,
                'device_name' => 'Test Device',
                'issue_description' => 'Test Issue',
                'lead_id' => 1
            ]);
            $request->setUserResolver(function() { return User::first(); });
            $controller = app()->make(\App\Http\Controllers\Ticket\TicketController::class);
            $response = $controller->store($request);
            $this->info("Status: " . $response->getStatusCode());
        } catch (\Illuminate\Validation\ValidationException $e) {
            $this->error("Validation Errors:");
            $this->error(json_encode($e->errors()));
        } catch (\Exception $e) {
            $this->error("Exception: " . $e->getMessage());
            $this->error($e->getTraceAsString());
        }
    }
}