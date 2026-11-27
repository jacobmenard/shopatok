<?php

namespace App\Http\Resources;

use App\Services\Pricing;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\CartItem */
class CartItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $variant = $this->variant;
        $product = $variant->product;
        $unit = Pricing::customerUnitPriceCents($variant);

        return [
            'id' => $this->id,
            'quantity' => $this->quantity,
            'unit_price_cents' => $unit,
            'line_total_cents' => $unit * $this->quantity,
            'variant' => [
                'id' => $variant->id,
                'name' => $variant->name,
                'stock' => $variant->stock,
            ],
            'product' => [
                'id' => $product->id,
                'slug' => $product->slug,
                'name' => $product->name,
                'image_url' => $product->images->first()?->url(),
            ],
            'shop' => [
                'id' => $product->shop->id,
                'slug' => $product->shop->slug,
                'name' => $product->shop->name,
            ],
        ];
    }
}
