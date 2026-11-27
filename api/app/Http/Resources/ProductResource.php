<?php

namespace App\Http\Resources;

use App\Models\ProductVariant;
use App\Services\Pricing;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Full product detail. Shop-only fields (the shop's own price, SKU,
 * low-stock threshold) appear only when the viewer owns the shop.
 *
 * @mixin \App\Models\Product
 */
class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isOwner = $request->user()?->id !== null
            && $this->relationLoaded('shop')
            && $request->user()->id === $this->shop->owner_id;

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'status' => $this->status->value,
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null),
            'shop' => $this->whenLoaded('shop', fn () => [
                'id' => $this->shop->id,
                'slug' => $this->shop->slug,
                'name' => $this->shop->name,
                'logo_url' => $this->shop->logoUrl(),
            ]),
            'price_cents' => Pricing::customerFromPriceCents($this->resource),
            'platform_fee_cents' => Pricing::feeCents(),
            'images' => $this->whenLoaded('images', fn () => $this->images->map(fn ($image) => [
                'id' => $image->id,
                'url' => $image->url(),
            ])),
            'variants' => $this->whenLoaded('variants', fn () => $this->variants->map(fn (ProductVariant $variant) => array_filter([
                'id' => $variant->id,
                'name' => $variant->name,
                'price_cents' => $variant->shopPriceCents() + Pricing::feeCents(),
                'stock' => $variant->stock,
                'in_stock' => $variant->stock > 0,
                'shop_price_cents' => $isOwner ? $variant->shopPriceCents() : null,
                'price_override_cents' => $isOwner ? $variant->price_cents : null,
                'sku' => $isOwner ? $variant->sku : null,
            ], fn ($value) => $value !== null))),
            'total_stock' => $this->whenLoaded('variants', fn () => $this->variants->sum('stock')),
            'rating' => [
                'average' => $this->rating_avg,
                'count' => $this->rating_count,
            ],
            $this->mergeWhen($isOwner, fn () => [
                'base_price_cents' => $this->base_price_cents,
                'sku' => $this->sku,
                'low_stock_threshold' => $this->low_stock_threshold,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
