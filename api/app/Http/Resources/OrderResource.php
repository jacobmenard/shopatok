<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One resource for both sides. The transaction code is shown only to the
 * customer who placed the order; earnings only to the shop owner.
 *
 * @mixin \App\Models\Order
 */
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $viewerId = $request->user()?->id;
        $isCustomer = $viewerId === $this->customer_id;
        $isShopOwner = $this->relationLoaded('shop') && $viewerId === $this->shop->owner_id;

        return [
            'id' => $this->id,
            'order_no' => $this->order_no,
            'status' => $this->status->value,
            'payment_method' => $this->payment_method->value,
            'payment_status' => $this->payment_status->value,
            'customer_name' => $this->customer_name,
            'customer_mobile' => $this->when($isShopOwner, $this->customer_mobile),
            'subtotal_cents' => $this->subtotal_cents,
            'discount_cents' => $this->discount_cents,
            'total_cents' => $this->total_cents,
            'items_count' => $this->whenLoaded('items', fn () => $this->items->sum('quantity')),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'transaction_code' => $this->when($isCustomer, $this->transaction_code),
            $this->mergeWhen($isShopOwner, fn () => [
                'platform_fee_cents' => $this->platform_fee_cents,
                'earnings_cents' => $this->total_cents - $this->platform_fee_cents,
            ]),
            'shop' => $this->whenLoaded('shop', fn () => [
                'id' => $this->shop->id,
                'slug' => $this->shop->slug,
                'name' => $this->shop->name,
                'pickup_address' => $this->shop->pickupAddress(),
                'landmark' => $this->shop->landmark,
                'pickup_hours' => $this->shop->pickup_hours,
                'contact_mobile' => $this->shop->contact_mobile,
            ]),
            'timeline' => [
                'placed_at' => $this->created_at->toIso8601String(),
                'confirmed_at' => $this->confirmed_at?->toIso8601String(),
                'ready_at' => $this->ready_at?->toIso8601String(),
                'picked_up_at' => $this->picked_up_at?->toIso8601String(),
                'delivered_at' => $this->delivered_at?->toIso8601String(),
                'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            ],
            'cancel_reason' => $this->cancel_reason,
        ];
    }
}
