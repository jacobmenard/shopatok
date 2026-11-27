<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Shop */
class ShopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null),
            'logo_url' => $this->logoUrl(),
            'banner_url' => $this->bannerUrl(),
            'city' => $this->city,
            'province' => $this->province,
            'pickup' => [
                'street' => $this->street,
                'barangay' => $this->barangay,
                'city' => $this->city,
                'province' => $this->province,
                'zip' => $this->zip,
                'landmark' => $this->landmark,
                'hours' => $this->pickup_hours,
                'full_address' => $this->pickupAddress(),
            ],
            'contact_mobile' => $this->contact_mobile,
            'status' => $this->status->value,
            'rating' => [
                'average' => $this->rating_avg,
                'count' => $this->rating_count,
            ],
            'followers_count' => $this->followers_count,
            'products_count' => $this->whenCounted('products'),
            'posts_count' => $this->whenCounted('posts'),
            'is_following' => $this->when(isset($this->is_following), fn () => (bool) $this->is_following),
            'preview_products' => ProductSummaryResource::collection($this->whenLoaded('products')),
        ];
    }
}
