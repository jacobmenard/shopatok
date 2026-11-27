<?php

namespace App\Http\Controllers\Api\Concerns;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

trait LoadsPostCards
{
    /**
     * Eager-load everything a post card shows, plus whether the viewer liked it.
     *
     * @param  Builder<\App\Models\Post>  $query
     * @return Builder<\App\Models\Post>
     */
    protected function withPostCardData(Builder $query, ?User $viewer): Builder
    {
        $query->with([
            'shop',
            'media',
            'products' => fn ($products) => $products->with(['images', 'variants']),
        ]);

        if ($viewer) {
            $query->withExists(['likers as liked_by_me' => fn ($likers) => $likers->whereKey($viewer->id)]);
        }

        return $query;
    }
}
