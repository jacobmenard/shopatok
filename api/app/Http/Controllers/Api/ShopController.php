<?php

namespace App\Http\Controllers\Api;

use App\Enums\ProductStatus;
use App\Http\Controllers\Api\Concerns\LoadsPostCards;
use App\Http\Controllers\Controller;
use App\Http\Resources\PostResource;
use App\Http\Resources\ProductSummaryResource;
use App\Http\Resources\ShopResource;
use App\Models\Shop;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ShopController extends Controller
{
    use LoadsPostCards;

    /**
     * Shop search: ?q= (name, category, city), ?category= (slug),
     * ?sort=relevance|top_rated|most_followed.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:80'],
            'category' => ['nullable', 'string', 'max:80'],
            'sort' => ['nullable', 'in:relevance,top_rated,most_followed'],
        ]);

        $term = trim($data['q'] ?? '');

        $query = Shop::query()
            ->approved()
            ->with(['category', 'products' => fn ($q) => $q->where('status', ProductStatus::Published)
                ->with(['images', 'variants'])->latest()->limit(3)])
            ->withCount(['products' => fn ($q) => $q->where('status', ProductStatus::Published)])
            ->when($term !== '', function (Builder $q) use ($term) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $term).'%';
                $q->where(fn (Builder $w) => $w
                    ->where('name', 'like', $like)
                    ->orWhere('city', 'like', $like)
                    ->orWhereHas('category', fn (Builder $c) => $c->where('name', 'like', $like)));
            })
            ->when($data['category'] ?? null, fn (Builder $q, string $slug) => $q->whereHas(
                'category',
                fn (Builder $c) => $c->where('slug', $slug)
            ));

        $this->withFollowing($query, $request);

        match ($data['sort'] ?? 'relevance') {
            'top_rated' => $query->orderByDesc('rating_avg')->orderByDesc('rating_count'),
            'most_followed' => $query->orderByDesc('followers_count'),
            default => $query->orderByDesc('followers_count')->orderByDesc('rating_avg'),
        };

        return ShopResource::collection($query->orderBy('id')->paginate(20));
    }

    public function show(Request $request, Shop $shop): ShopResource
    {
        abort_unless($shop->isApproved(), 404);

        $query = Shop::whereKey($shop->id)
            ->with('category')
            ->withCount([
                'products' => fn ($q) => $q->where('status', ProductStatus::Published),
                'posts',
            ]);

        $this->withFollowing($query, $request);

        return new ShopResource($query->firstOrFail());
    }

    public function products(Shop $shop): AnonymousResourceCollection
    {
        abort_unless($shop->isApproved(), 404);

        return ProductSummaryResource::collection(
            $shop->products()
                ->where('status', ProductStatus::Published)
                ->with(['images', 'variants'])
                ->latest()
                ->paginate(24)
        );
    }

    public function posts(Request $request, Shop $shop): AnonymousResourceCollection
    {
        abort_unless($shop->isApproved(), 404);

        $query = $shop->posts()->getQuery()->latest('published_at');

        return PostResource::collection(
            $this->withPostCardData($query, $request->user())->paginate(10)
        );
    }

    public function follow(Request $request, Shop $shop): JsonResponse
    {
        abort_unless($shop->isApproved(), 404);
        abort_if($shop->owner_id === $request->user()->id, 422, "You can't follow your own shop.");

        DB::transaction(function () use ($request, $shop) {
            $changes = $shop->followers()->syncWithoutDetaching([$request->user()->id => ['created_at' => now()]]);

            if ($changes['attached'] !== []) {
                $shop->increment('followers_count');
            }
        });

        return response()->json(['following' => true, 'followers_count' => $shop->fresh()->followers_count]);
    }

    public function unfollow(Request $request, Shop $shop): JsonResponse
    {
        DB::transaction(function () use ($request, $shop) {
            if ($shop->followers()->detach($request->user()->id) > 0) {
                $shop->decrement('followers_count');
            }
        });

        return response()->json(['following' => false, 'followers_count' => $shop->fresh()->followers_count]);
    }

    /**
     * @param  Builder<Shop>  $query
     */
    private function withFollowing(Builder $query, Request $request): void
    {
        if ($user = $request->user()) {
            $query->withExists(['followers as is_following' => fn ($f) => $f->whereKey($user->id)]);
        }
    }
}
