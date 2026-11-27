<?php

namespace App\Http\Controllers\Api;

use App\Enums\PaymentMethod;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Services\CheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CheckoutController extends Controller
{
    public function store(Request $request, CheckoutService $checkout): JsonResponse
    {
        $data = $request->validate([
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
            'customer_mobile' => ['nullable', 'string', 'regex:/^(09|\+639)\d{9}$/'],
        ]);

        $orders = $checkout->checkout(
            $request->user(),
            PaymentMethod::from($data['payment_method']),
            $data['customer_mobile'] ?? null,
        );

        return OrderResource::collection($orders)->response()->setStatusCode(201);
    }
}
