<?php

namespace App\Http\Controllers\System;

use App\Http\Controllers\Controller;
use App\Models\TicketCommission;
use App\Models\User;
use App\Services\CommissionService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CommissionController extends Controller
{
    public function __construct(protected CommissionService $commissionService) {}

    public function index(Request $request)
    {
        $authUser = $request->user();
        $isAdmin = $authUser->role === 'admin';
        $month = $request->string('month')->toString() ?: now()->format('Y-m');
        $selectedUserId = $isAdmin ? $request->input('user_id') : $authUser->id;
        $status = $request->string('status')->toString();

        $query = TicketCommission::with([
            'user:id,name,role,base_salary,commission_rate,warranty_bonus',
            'ticket:id,ticket_code,device_name,type,status,service_fee,actual_cost,completed_at',
        ])->where('period_month', $month);

        if ($selectedUserId) {
            $query->where('user_id', $selectedUserId);
        }

        if ($status && in_array($status, ['pending', 'approved', 'paid'], true)) {
            $query->where('status', $status);
        }

        $commissions = $query->latest()->get();

        $staffQuery = User::query()->where('status', 'active');
        if (!$isAdmin) {
            $staffQuery->where('id', $authUser->id);
        } elseif ($selectedUserId) {
            $staffQuery->where('id', $selectedUserId);
        }

        $summary = $staffQuery->orderBy('name')->get()->map(function (User $u) use ($commissions) {
            $rows = $commissions->where('user_id', $u->id);
            $repairCommission = (float) $rows->whereIn('ticket.type', ['repair', 'repair_onsite'])->sum('commission_amount');
            $warrantyBonus = (float) $rows->whereIn('ticket.type', ['warranty', 'warranty_onsite'])->sum('commission_amount');
            $totalCommission = (float) $rows->sum('commission_amount');
            $baseSalary = (float) ($u->base_salary ?? 0);

            return [
                'user_id' => $u->id,
                'name' => $u->name,
                'role' => $u->role,
                'base_salary' => $baseSalary,
                'commission_rate' => (float) ($u->commission_rate ?? 0),
                'warranty_bonus_rate' => (float) ($u->warranty_bonus ?? 0),
                'ticket_count' => $rows->count(),
                'repair_commission' => $repairCommission,
                'warranty_bonus' => $warrantyBonus,
                'total_commission' => $totalCommission,
                'pending_amount' => (float) $rows->where('status', 'pending')->sum('commission_amount'),
                'approved_amount' => (float) $rows->where('status', 'approved')->sum('commission_amount'),
                'paid_amount' => (float) $rows->where('status', 'paid')->sum('commission_amount'),
                'total_income' => $baseSalary + $totalCommission,
            ];
        })->values();

        return Inertia::render('Commissions/Index', [
            'commissions' => $commissions,
            'summary' => $summary,
            'users' => $isAdmin ? User::select('id', 'name', 'role')->orderBy('name')->get() : [],
            'filters' => [
                'month' => $month,
                'user_id' => $selectedUserId ? (string) $selectedUserId : '',
                'status' => $status,
            ],
            'isAdmin' => $isAdmin,
        ]);
    }

    public function approve(TicketCommission $commission)
    {
        $this->commissionService->approve($commission);

        return back()->with('success', 'Đã duyệt hoa hồng ticket.');
    }

    public function markPaid(TicketCommission $commission)
    {
        $this->commissionService->markPaid($commission);

        return back()->with('success', 'Đã xác nhận chi trả hoa hồng.');
    }
}
