<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Post */
class PostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'caption' => $this->caption,
            'published_at' => $this->published_at->toIso8601String(),
            'view_count' => $this->view_count,
            'likes_count' => $this->likes_count,
            'comments_count' => $this->comments_count,
            'liked_by_me' => (bool) ($this->liked_by_me ?? false),
            'unanswered_comments_count' => $this->whenHas('unanswered_count'),
            'shop' => $this->whenLoaded('shop', fn () => [
                'id' => $this->shop->id,
                'slug' => $this->shop->slug,
                'name' => $this->shop->name,
                'logo_url' => $this->shop->logoUrl(),
            ]),
            'media' => $this->whenLoaded('media', fn () => $this->media->map(fn ($media) => [
                'id' => $media->id,
                'type' => $media->type,
                'url' => $media->url(),
            ])),
            'products' => ProductSummaryResource::collection($this->whenLoaded('products')),
        ];
    }
}
