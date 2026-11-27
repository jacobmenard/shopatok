<?php

use App\Exceptions\InvalidOrderTransition;
use App\Http\Middleware\AuthenticateOptionally;
use App\Http\Middleware\EnsureUserHasShop;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\EnsureUserIsAdmin;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'auth.optional' => AuthenticateOptionally::class,
            'seller' => EnsureUserHasShop::class,
            'admin' => EnsureUserIsAdmin::class,
            'active' => EnsureUserIsActive::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson()
        );

        $exceptions->render(function (InvalidOrderTransition $e, Request $request) {
            return response()->json([
                'message' => $e->getMessage(),
                'status' => $e->from->value,
            ], 409);
        });
    })->create();
