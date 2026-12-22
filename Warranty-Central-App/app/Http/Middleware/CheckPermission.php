<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();
        if (! $user) {
            abort(401);
        }

        $allowed = array_filter(array_map('trim', explode('|', $permission)));
        foreach ($allowed as $code) {
            if ($user->isAdmin() || $user->hasPermission($code)) {
                return $next($request);
            }
        }

        abort(403, 'Bạn chưa được cấp quyền thực hiện chức năng này.');
    }
}
