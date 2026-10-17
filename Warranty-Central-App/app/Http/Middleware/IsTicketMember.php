<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class IsTicketMember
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

        if (! $ticket || ! $user) {
            abort(403, 'Không có quyền truy cập.');
        }

        // Admin has full access
        if ($user->role === 'admin') {
            return $next($request);
        }

        // Check if the user is assigned to this ticket (as lead, technician, or member)
        $isMember = $ticket->users()->where('users.id', $user->id)->exists();

        if (! $isMember) {
            abort(403, 'Bạn không thuộc đơn xử lý này nên không có quyền thao tác linh kiện.');
        }

        return $next($request);
    }
}
