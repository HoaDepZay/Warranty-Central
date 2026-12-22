<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Part;
use App\Models\Ticket;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $currentUser = Auth::user();

        $globalStats = Cache::remember('admin_dashboard_global_v1', 60, fn () => $this->buildGlobalStats());

        $myCaseStats = Cache::remember("admin_dashboard_user_{$currentUser->id}_v1", 30, function () use ($currentUser) {
            $myTicketQuery = Ticket::whereHas('users', function ($q) use ($currentUser) {
                $q->where('users.id', $currentUser->id);
            });

            $myTotalTickets = (clone $myTicketQuery)->count();
            $myActiveTickets = (clone $myTicketQuery)->whereNotIn('status', ['completed', 'returned', 'cancelled'])->count();
            $myCompletedTickets = (clone $myTicketQuery)->whereIn('status', ['completed', 'returned'])->count();

            $myAsLead = Ticket::whereHas('users', function ($q) use ($currentUser) {
                $q->where('users.id', $currentUser->id)->where('ticket_user.role', 'lead');
            })->count();

            $myAsTech = Ticket::whereHas('users', function ($q) use ($currentUser) {
                $q->where('users.id', $currentUser->id)->where('ticket_user.role', 'technician');
            })->count();

            $myRecentTickets = (clone $myTicketQuery)
                ->with('customer:id,name,phone')
                ->orderBy('updated_at', 'desc')
                ->limit(5)
                ->get()
                ->map(function ($ticket) {
                    return [
                        'id' => $ticket->id,
                        'ticket_code' => $ticket->ticket_code,
                        'device_name' => $ticket->device_name,
                        'customer_name' => $ticket->customer?->name ?? '---',
                        'customer_phone' => $ticket->customer?->phone ?? '---',
                        'status' => $ticket->status,
                        'priority' => $ticket->priority ?? 'medium',
                        'updated_at' => $ticket->updated_at?->diffForHumans() ?? '',
                        'type' => $ticket->type ?? 'repair',
                    ];
                });

            return [
                'total' => $myTotalTickets,
                'active' => $myActiveTickets,
                'completed' => $myCompletedTickets,
                'as_lead' => $myAsLead,
                'as_technician' => $myAsTech,
                'recent_tickets' => $myRecentTickets,
            ];
        });

        return Inertia::render('Dashboard', array_merge($globalStats, [
            'myCaseStats' => $myCaseStats,
        ]));
    }

    private function buildGlobalStats(): array
    {
        $today = Carbon::today();
        $now = Carbon::now();

        // ==========================================
        // 1. THỐNG KÊ CASE (TICKETS STATISTICS)
        // ==========================================
        $totalTickets = Ticket::count();
        $statusCounts = Ticket::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status')
            ->toArray();

        $typeCounts = Ticket::select('type', DB::raw('count(*) as count'))
            ->groupBy('type')
            ->pluck('count', 'type')
            ->toArray();

        $newToday = Ticket::whereDate('created_at', $today)->count();
        $newThisWeek = Ticket::where('created_at', '>=', $now->copy()->startOfWeek())->count();
        $newThisMonth = Ticket::where('created_at', '>=', $now->copy()->startOfMonth())->count();

        $completedTicketsCount = ($statusCounts['completed'] ?? 0) + ($statusCounts['returned'] ?? 0);
        $completionRate = $totalTickets > 0 ? round(($completedTicketsCount / $totalTickets) * 100, 1) : 0;

        $ticketStats = [
            'total' => $totalTickets,
            'by_status' => [
                'pending' => $statusCounts['pending'] ?? 0,
                'diagnosing' => $statusCounts['diagnosing'] ?? 0,
                'waiting_for_parts' => $statusCounts['waiting_for_parts'] ?? 0,
                'repairing' => $statusCounts['repairing'] ?? 0,
                'testing' => $statusCounts['testing'] ?? 0,
                'completed' => $statusCounts['completed'] ?? 0,
                'returned' => $statusCounts['returned'] ?? 0,
                'cancelled' => $statusCounts['cancelled'] ?? 0,
            ],
            'by_type' => [
                'repair' => ($typeCounts['repair'] ?? 0) + ($typeCounts['repair_onsite'] ?? 0),
                'warranty' => ($typeCounts['warranty'] ?? 0) + ($typeCounts['warranty_onsite'] ?? 0),
                'onsite' => ($typeCounts['warranty_onsite'] ?? 0) + ($typeCounts['repair_onsite'] ?? 0) + ($typeCounts['on-site'] ?? 0),
            ],
            'new_today' => $newToday,
            'new_this_week' => $newThisWeek,
            'new_this_month' => $newThisMonth,
            'completion_rate' => $completionRate,
            'active_in_progress' => ($statusCounts['diagnosing'] ?? 0) + ($statusCounts['waiting_for_parts'] ?? 0) + ($statusCounts['repairing'] ?? 0) + ($statusCounts['testing'] ?? 0),
        ];

        // ==========================================
        // 2. THỐNG KÊ CASE TRỄ HẠN (OVERDUE CASES)
        // ==========================================
        $threeDaysAgo = $now->copy()->subDays(3);
        $overdueQuery = Ticket::whereNotIn('status', ['completed', 'returned', 'cancelled'])
            ->where(function ($query) use ($today, $threeDaysAgo) {
                $query->where(function ($q) use ($today) {
                    $q->whereNotNull('customer_desired_date')
                      ->whereDate('customer_desired_date', '<', $today);
                })->orWhere(function ($q) use ($threeDaysAgo) {
                    $q->whereNull('customer_desired_date')
                      ->where('created_at', '<', $threeDaysAgo);
                });
            });

        $totalOverdue = (clone $overdueQuery)->count();
        $overdueByPriority = (clone $overdueQuery)
            ->select('priority', DB::raw('count(*) as count'))
            ->groupBy('priority')
            ->pluck('count', 'priority')
            ->toArray();

        $topOverdueList = (clone $overdueQuery)
            ->with([
                'customer:id,name,phone',
                'users' => function ($q) {
                    $q->select('users.id', 'users.name', 'users.role')->withPivot('role');
                }
            ])
            ->orderBy('created_at', 'asc')
            ->limit(6)
            ->get()
            ->map(function ($ticket) {
                $deadline = $ticket->customer_desired_date
                    ? Carbon::parse($ticket->customer_desired_date)
                    : $ticket->created_at->addDays(3);
                $daysOverdue = max(1, (int) $deadline->diffInDays(Carbon::now(), false));
                $lead = $ticket->users->firstWhere('pivot.role', 'lead') ?? $ticket->users->first();

                return [
                    'id' => $ticket->id,
                    'ticket_code' => $ticket->ticket_code,
                    'device_name' => $ticket->device_name,
                    'customer_name' => $ticket->customer?->name ?? 'Khách vãng lai',
                    'customer_phone' => $ticket->customer?->phone ?? '---',
                    'priority' => $ticket->priority ?? 'medium',
                    'status' => $ticket->status,
                    'days_overdue' => $daysOverdue,
                    'deadline' => $deadline->format('d/m/Y'),
                    'lead_name' => $lead?->name ?? 'Chưa phân công',
                ];
            });

        $overdueStats = [
            'total_overdue' => $totalOverdue,
            'by_priority' => [
                'urgent' => $overdueByPriority['urgent'] ?? 0,
                'high' => $overdueByPriority['high'] ?? 0,
                'medium' => $overdueByPriority['medium'] ?? 0,
                'low' => $overdueByPriority['low'] ?? 0,
            ],
            'top_list' => $topOverdueList,
        ];

        // ==========================================
        // 4. THỐNG KÊ DOANH THU (REVENUE STATISTICS)
        // ==========================================
        $repairRevenue = (float) Ticket::whereIn('status', ['completed', 'returned'])->sum('actual_cost');
        $retailRevenue = (float) Order::where('status', 'completed')->sum('total_amount');
        $totalRevenue = $repairRevenue + $retailRevenue;

        $paidRepairRevenue = (float) Ticket::whereIn('status', ['completed', 'returned'])
            ->where('payment_status', 'paid')
            ->sum('actual_cost');
        $paidRevenue = $paidRepairRevenue + $retailRevenue;

        $unpaidRevenue = (float) Ticket::whereIn('status', ['completed', 'returned'])
            ->where(function ($q) {
                $q->whereNull('payment_status')->orWhere('payment_status', '!=', 'paid');
            })
            ->sum('actual_cost');

        $startThisMonth = $now->copy()->startOfMonth();
        $startLastMonth = $now->copy()->subMonth()->startOfMonth();
        $endLastMonth = $now->copy()->subMonth()->endOfMonth();

        $thisMonthTicketRev = (float) Ticket::whereIn('status', ['completed', 'returned'])
            ->where(function ($q) use ($startThisMonth) {
                $q->where('completed_at', '>=', $startThisMonth)
                  ->orWhere(function ($sq) use ($startThisMonth) {
                      $sq->whereNull('completed_at')->where('updated_at', '>=', $startThisMonth);
                  });
            })
            ->sum('actual_cost');

        $thisMonthRetailRev = (float) Order::where('status', 'completed')
            ->where('created_at', '>=', $startThisMonth)
            ->sum('total_amount');
        $thisMonthRevenue = $thisMonthTicketRev + $thisMonthRetailRev;

        $lastMonthTicketRev = (float) Ticket::whereIn('status', ['completed', 'returned'])
            ->where(function ($q) use ($startLastMonth, $endLastMonth) {
                $q->whereBetween('completed_at', [$startLastMonth, $endLastMonth])
                  ->orWhere(function ($sq) use ($startLastMonth, $endLastMonth) {
                      $sq->whereNull('completed_at')->whereBetween('updated_at', [$startLastMonth, $endLastMonth]);
                  });
            })
            ->sum('actual_cost');

        $lastMonthRetailRev = (float) Order::where('status', 'completed')
            ->whereBetween('created_at', [$startLastMonth, $endLastMonth])
            ->sum('total_amount');
        $lastMonthRevenue = $lastMonthTicketRev + $lastMonthRetailRev;

        $growthRate = 0;
        if ($lastMonthRevenue > 0) {
            $growthRate = round((($thisMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100, 1);
        }

        // Biểu đồ 6 tháng gần nhất
        $monthlyChart = [];
        for ($i = 5; $i >= 0; $i--) {
            $mStart = $now->copy()->subMonths($i)->startOfMonth();
            $mEnd = $now->copy()->subMonths($i)->endOfMonth();
            $monthLabel = 'T' . $mStart->format('m/y');

            $tRev = (float) Ticket::whereIn('status', ['completed', 'returned'])
                ->where(function ($q) use ($mStart, $mEnd) {
                    $q->whereBetween('completed_at', [$mStart, $mEnd])
                      ->orWhere(function ($sq) use ($mStart, $mEnd) {
                          $sq->whereNull('completed_at')->whereBetween('updated_at', [$mStart, $mEnd]);
                      });
                })
                ->sum('actual_cost');

            $oRev = (float) Order::where('status', 'completed')
                ->whereBetween('created_at', [$mStart, $mEnd])
                ->sum('total_amount');

            $monthlyChart[] = [
                'month' => $monthLabel,
                'repair' => $tRev,
                'retail' => $oRev,
                'total' => $tRev + $oRev,
            ];
        }

        $revenueStats = [
            'total_revenue' => $totalRevenue,
            'repair_revenue' => $repairRevenue,
            'retail_revenue' => $retailRevenue,
            'paid_revenue' => $paidRevenue,
            'unpaid_revenue' => $unpaidRevenue,
            'this_month_revenue' => $thisMonthRevenue,
            'last_month_revenue' => $lastMonthRevenue,
            'growth_rate' => $growthRate,
            'monthly_chart' => $monthlyChart,
        ];

        // ==========================================
        // 5. THỐNG KÊ CẢNH BÁO TỒN KHO LINH KIỆN
        // ==========================================
        $totalParts = Part::count();
        $partsWithStock = Part::query()
            ->withSum('warehouses as total_stock', 'part_warehouse.stock')
            ->with(['unit:id,name', 'brand:id,name', 'category:id,name'])
            ->get();

        $outOfStockCount = 0;
        $lowStockCount = 0;
        $healthyStockCount = 0;
        $urgentRestockList = [];

        foreach ($partsWithStock as $part) {
            $stock = (int) ($part->total_stock ?? 0);
            $min = (int) $part->min_stock_level;

            if ($stock <= 0) {
                $outOfStockCount++;
                $urgentRestockList[] = [
                    'id' => $part->id,
                    'sku' => $part->sku,
                    'name' => $part->name,
                    'stock' => $stock,
                    'min_stock' => $min,
                    'price' => (float) $part->price,
                    'status' => 'out_of_stock',
                    'unit' => $part->unit?->name ?? 'Cái',
                    'brand' => $part->brand?->name ?? '---',
                    'category' => $part->category?->name ?? '---',
                ];
            } elseif ($stock <= $min) {
                $lowStockCount++;
                $urgentRestockList[] = [
                    'id' => $part->id,
                    'sku' => $part->sku,
                    'name' => $part->name,
                    'stock' => $stock,
                    'min_stock' => $min,
                    'price' => (float) $part->price,
                    'status' => 'low_stock',
                    'unit' => $part->unit?->name ?? 'Cái',
                    'brand' => $part->brand?->name ?? '---',
                    'category' => $part->category?->name ?? '---',
                ];
            } else {
                $healthyStockCount++;
            }
        }

        usort($urgentRestockList, function ($a, $b) {
            return ($a['stock'] - $a['min_stock']) <=> ($b['stock'] - $b['min_stock']);
        });

        $inventoryStats = [
            'total_parts' => $totalParts,
            'out_of_stock_count' => $outOfStockCount,
            'low_stock_count' => $lowStockCount,
            'healthy_stock_count' => $healthyStockCount,
            'urgent_list' => array_slice($urgentRestockList, 0, 6),
        ];

        // ==========================================
        // 6. THỐNG KÊ NHÂN SỰ (STAFF STATISTICS)
        // ==========================================
        $totalStaff = User::count();
        $staffByRole = User::select('role', DB::raw('count(*) as count'))
            ->groupBy('role')
            ->pluck('count', 'role')
            ->toArray();

        $staffByStatus = User::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status')
            ->toArray();

        $topTechnicians = User::whereIn('role', ['technician', 'lead', 'admin'])
            ->withCount([
                'tickets as completed_cases_count' => function ($q) {
                    $q->whereIn('status', ['completed', 'returned']);
                },
                'tickets as active_cases_count' => function ($q) {
                    $q->whereNotIn('status', ['completed', 'returned', 'cancelled']);
                }
            ])
            ->orderBy('completed_cases_count', 'desc')
            ->limit(5)
            ->get(['id', 'name', 'email', 'role', 'status'])
            ->map(function ($tech) {
                return [
                    'id' => $tech->id,
                    'name' => $tech->name,
                    'email' => $tech->email,
                    'role' => $tech->role,
                    'status' => $tech->status,
                    'completed_count' => $tech->completed_cases_count,
                    'active_count' => $tech->active_cases_count,
                ];
            });

        $staffStats = [
            'total_staff' => $totalStaff,
            'by_role' => [
                'admin' => $staffByRole['admin'] ?? 0,
                'lead' => $staffByRole['lead'] ?? 0,
                'technician' => $staffByRole['technician'] ?? 0,
                'staff' => $staffByRole['staff'] ?? 0,
            ],
            'by_status' => [
                'active' => $staffByStatus['active'] ?? 0,
                'pending' => $staffByStatus['pending'] ?? 0,
                'inactive' => $staffByStatus['inactive'] ?? 0,
            ],
            'top_technicians' => $topTechnicians,
        ];

        return [
            'ticketStats' => $ticketStats,
            'overdueStats' => $overdueStats,
            'revenueStats' => $revenueStats,
            'inventoryStats' => $inventoryStats,
            'staffStats' => $staffStats,
        ];
    }
}
