<?php

namespace App\Http\Resources;

use App\Services\Pricing;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Compact product card used in feeds, shop previews and post tags.
 *
 * @mixin \App\Models\Product
 */
class ProductSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'price_cents' => Pricing::customerFromPriceCents($this->resource),
            'image_url' => $this->relationLoaded('images') ? $this->images->first()?->url() : null,
            'rating' => [
                'average' => $this->rating_avg,
                'count' => $this->rating_count,
            ],
        ];
    }
}
