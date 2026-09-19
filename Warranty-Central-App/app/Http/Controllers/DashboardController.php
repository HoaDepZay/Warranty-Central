<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\User;
use App\Models\Ticket;
use App\Models\Part;

class DashboardController extends Controller
{
    public function index()
    {
        return Inertia::render('Dashboard', [
            'totalUsers' => User::count(),
            'totalTickets' => Ticket::count(),
            'totalParts' => Part::count(),
        ]);
    }
}