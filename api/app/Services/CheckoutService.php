<?php

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Enums\ProductStatus;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CheckoutService
{
    public function __construct(private readonly OrderCodes $codes) {}

    /**
     * Turn the user's cart into one order per shop. Stock is locked and
     * decremented inside the transaction so two buyers can't oversell.
     *
     * @return Collection<int, Order>
     *
     * @throws ValidationException
     */
    public function checkout(User $customer, PaymentMethod $method, ?string $mobile = null): Collection
    {
        return DB::transaction(function () use ($customer, $method, $mobile) {
            /** @var Collection<int, CartItem> $cart */
            $cart = $customer->cartItems()->get();

            if ($cart->isEmpty()) {
                throw ValidationException::withMessages(['cart' => 'Your cart is empty.']);
            }

            $variants = ProductVariant::query()
                ->with('product.shop')
                ->whereIn('id', $cart->pluck('product_variant_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $this->assertPurchasable($cart, $variants, $customer);

            $fee = Pricing::feeCents();
            $orders = collect();

            $cart->groupBy(fn (CartItem $item) => $variants[$item->product_variant_id]->product->shop_id)
                ->each(function (Collection $items, int $shopId) use ($variants, $customer, $method, $mobile, $fee, $orders) {
                    $lines = $items->map(function (CartItem $item) use ($variants, $fee) {
                        $variant = $variants[$item->product_variant_id];
                        $unit = $variant->shopPriceCents() + $fee;

                        return [
                            'product_id' => $variant->product_id,
                            'product_variant_id' => $variant->id,
                            'product_name' => $variant->product->name,
                            'variant_name' => $variant->name,
                            'unit_price_cents' => $unit,
                            'platform_fee_cents' => $fee * $item->quantity,
                            'quantity' => $item->quantity,
                            'line_total_cents' => $unit * $item->quantity,
                        ];
                    });

                    $subtotal = $lines->sum('line_total_cents');

                    $order = new Order([
                        'order_no' => $this->codes->orderNumber(),
                        'transaction_code' => $this->codes->transactionCode(),
                        'shop_id' => $shopId,
                        'customer_name' => $customer->name,
                        'customer_mobile' => $mobile ?? $customer->mobile,
                        'subtotal_cents' => $subtotal,
                        'discount_cents' => 0,
                        'platform_fee_cents' => $lines->sum('platform_fee_cents'),
                        'total_cents' => $subtotal,
                        'payment_method' => $method,
                    ]);
                    $order->customer()->associate($customer);
                    $order->save();
                    $order->items()->createMany($lines->all());

                    foreach ($items as $item) {
                        $variants[$item->product_variant_id]->decrement('stock', $item->quantity);
                    }

                    $orders->push($order);
                });

            $customer->cartItems()->delete();

            return $orders->each->load(['items', 'shop']);
        });
    }

    /**
     * @param  Collection<int, CartItem>  $cart
     * @param  Collection<int, ProductVariant>  $variants
     *
     * @throws ValidationException
     */
    private function assertPurchasable(Collection $cart, Collection $variants, User $customer): void
    {
        $errors = [];

        foreach ($cart as $item) {
            $variant = $variants->get($item->product_variant_id);
            $label = $variant ? "{$variant->product->name} ({$variant->name})" : 'An item';

            if (! $variant
                || $variant->product->status !== ProductStatus::Published
                || ! $variant->product->shop->isApproved()) {
                $errors["cart.{$item->id}"] = "{$label} is no longer available.";
            } elseif ($variant->product->shop->owner_id === $customer->id) {
                $errors["cart.{$item->id}"] = "You can't buy {$label} from your own shop.";
            } elseif ($variant->stock < $item->quantity) {
                $errors["cart.{$item->id}"] = "Only {$variant->stock} left of {$label}.";
            }
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }
}
