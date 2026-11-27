<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\LoadsPostCards;
use App\Http\Controllers\Controller;
use App\Http\Resources\PostResource;
use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class FeedController extends Controller
{
    use LoadsPostCards;

    /**
     * Main feed: recent posts from approved shops, ranked by trending score
     * (recent visits weighed against age). Optional ?category= filter.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['category' => ['nullable', 'string', 'max:80']]);

        $query = Post::query()
            ->fromApprovedShops()
            ->where('published_at', '>=', now()->subDays((int) config('shopatok.feed.max_age_days')))
            ->when($request->filled('category'), fn ($q) => $q->whereHas(
                'shop.category',
                fn ($c) => $c->where('slug', $request->string('category'))
            ))
            ->orderByDesc('trending_score')
            ->orderByDesc('published_at')
            ->orderByDesc('id');

        return PostResource::collection(
            $this->withPostCardData($query, $request->user())->paginate(10)
        );
    }
}
