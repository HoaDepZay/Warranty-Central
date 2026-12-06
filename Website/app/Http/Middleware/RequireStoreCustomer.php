<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireStoreCustomer
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->session()->has('store_customer') || ! $request->session()->has('store_token')) {
            return redirect()->guest(route('account.login'));
        }

        return $next($request);
    }
}
