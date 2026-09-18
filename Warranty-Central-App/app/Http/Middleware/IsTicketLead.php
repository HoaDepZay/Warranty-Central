<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class IsTicketLead
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $ticket = $request->route('ticket');
        $user = $request->user();

        // Admin has full access
        if ($user->role === 'admin') {
            return $next($request);
        }

        // Check if the authenticated user is the lead of the ticket
        $isLead = $ticket->users()->where('users.id', $user->id)->wherePivot('role', 'lead')->exists();

        if (! $isLead) {
            abort(403, 'Chỉ Admin hoặc Trưởng ticket (Lead) mới có quyền quản lý thành viên của đơn này.');
        }

        return $next($request);
    }
}
