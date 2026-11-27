<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductVariant;

/**
 * Customer prices are the shop's price plus the per-unit platform fee.
 */
class Pricing
{
    public static function feeCents(): int
    {
        return (int) config('shopatok.platform_fee_cents');
    }

    public static function customerUnitPriceCents(ProductVariant $variant): int
    {
        return $variant->shopPriceCents() + self::feeCents();
    }

    /**
     * Lowest customer price across the product's variants ("from ₱X").
     */
    public static function customerFromPriceCents(Product $product): int
    {
        $lowest = $product->relationLoaded('variants') && $product->variants->isNotEmpty()
            ? $product->variants->map(fn (ProductVariant $v) => $v->price_cents ?? $product->base_price_cents)->min()
            : $product->base_price_cents;

        return $lowest + self::feeCents();
    }
}
