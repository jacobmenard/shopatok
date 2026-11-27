<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_if($request->user()?->isSuspended(), Response::HTTP_FORBIDDEN, 'Your account is suspended.');

        return $next($request);
    }
}
