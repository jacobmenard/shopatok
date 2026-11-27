<?php

namespace App\Http\Controllers\Api\Seller;

use App\Enums\OrderStatus;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\Inventory;
use App\Services\OrderCodes;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends SellerController
{
    /**
     * ?status=pending|confirmed|ready_for_pickup|picked_up|delivered|cancelled, ?q= (order no. or customer)
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::enum(OrderStatus::class)],
            'q' => ['nullable', 'string', 'max:80'],
        ]);

        $shop = $this->shop($request);
        $term = trim($data['q'] ?? '');

        $orders = $shop->orders()
            ->with(['shop', 'items'])
            ->when($data['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($term !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('order_no', 'like', "%{$term}%")
                ->orWhere('customer_name', 'like', "%{$term}%")))
            ->latest()
            ->paginate(20);

        $counts = $shop->orders()->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        return OrderResource::collection($orders)->additional([
            'meta' => ['status_counts' => collect(OrderStatus::cases())
                ->mapWithKeys(fn (OrderStatus $s) => [$s->value => (int) ($counts[$s->value] ?? 0)])],
        ]);
    }

    public function show(Request $request, Order $order): OrderResource
    {
        $this->ensureOwned($request, $order);

        return new OrderResource($order->load(['shop', 'items']));
    }

    public function confirm(Request $request, Order $order): OrderResource
    {
        return $this->move($request, $order, OrderStatus::Confirmed);
    }

    public function ready(Request $request, Order $order): OrderResource
    {
        return $this->move($request, $order, OrderStatus::ReadyForPickup);
    }

    public function deliver(Request $request, Order $order): OrderResource
    {
        return $this->move($request, $order, OrderStatus::Delivered);
    }

    public function reject(Request $request, Order $order): OrderResource
    {
        $this->ensureOwned($request, $order);
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        DB::transaction(function () use ($order, $data) {
            $order->transitionTo(OrderStatus::Cancelled, $data['reason'] ?? 'Rejected by shop');
            Inventory::restock($order);
        });

        return new OrderResource($order->load(['shop', 'items']));
    }

    /**
     * The rider shows the customer's transaction code; only a match releases the items.
     */
    public function verifyPickup(Request $request, Order $order): OrderResource
    {
        $this->ensureOwned($request, $order);
        $data = $request->validate(['code' => ['required', 'string', 'max:20']]);

        if ($order->status !== OrderStatus::ReadyForPickup) {
            throw ValidationException::withMessages(['code' => 'This order is not waiting for pickup.']);
        }

        if (! hash_equals($order->transaction_code, OrderCodes::normalise($data['code']))) {
            throw ValidationException::withMessages(['code' => "The code doesn't match this order. Don't hand over the items."]);
        }

        $order->transitionTo(OrderStatus::PickedUp);

        return new OrderResource($order->load(['shop', 'items']));
    }

    private function move(Request $request, Order $order, OrderStatus $next): OrderResource
    {
        $this->ensureOwned($request, $order);
        $order->transitionTo($next);

        return new OrderResource($order->load(['shop', 'items']));
    }
}
