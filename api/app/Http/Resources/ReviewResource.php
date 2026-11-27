<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ProductReview */
class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'rating' => $this->rating,
            'body' => $this->body,
            'tags' => $this->tags ?? [],
            'author_name' => $this->displayName(),
            'is_anonymous' => $this->is_anonymous,
            'variant_name' => $this->variant_name,
            'verified_purchase' => true,
            'helpful_count' => $this->helpful_count,
            'voted_helpful' => (bool) ($this->voted_helpful ?? false),
            'photos' => $this->whenLoaded('photos', fn () => $this->photos->map(fn ($photo) => [
                'id' => $photo->id,
                'url' => $photo->url(),
            ])),
            'shop_reply' => $this->shop_reply,
            'shop_replied_at' => $this->shop_replied_at?->toIso8601String(),
            'product' => $this->whenLoaded('product', fn () => [
                'id' => $this->product->id,
                'slug' => $this->product->slug,
                'name' => $this->product->name,
            ]),
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
