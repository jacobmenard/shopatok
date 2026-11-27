<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasShop
{
    public function handle(Request $request, Closure $next): Response
    {
        $shop = $request->user()?->shop;

        abort_if($shop === null, Response::HTTP_FORBIDDEN, 'Open a shop first to use seller tools.');

        $request->attributes->set('shop', $shop);

        return $next($request);
    }
}
