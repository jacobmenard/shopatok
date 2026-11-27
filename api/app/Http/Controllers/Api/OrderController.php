<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\Inventory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return OrderResource::collection(
            $request->user()->orders()
                ->with(['shop', 'items.review'])
                ->latest()
                ->paginate(15)
        );
    }

    public function show(Request $request, Order $order): OrderResource
    {
        abort_unless($order->customer_id === $request->user()->id, 404);

        return new OrderResource($order->load(['shop', 'items.review']));
    }

    /**
     * Customers may cancel only before the shop confirms.
     */
    public function cancel(Request $request, Order $order): OrderResource
    {
        abort_unless($order->customer_id === $request->user()->id, 404);
        abort_unless($order->status === OrderStatus::Pending, 422, 'This order can no longer be cancelled.');

        DB::transaction(function () use ($order) {
            $order->transitionTo(OrderStatus::Cancelled, 'Cancelled by customer');
            Inventory::restock($order);
        });

        return new OrderResource($order->load(['shop', 'items.review']));
    }
}
