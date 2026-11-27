<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Http\Resources\ProductSummaryResource;
use App\Http\Resources\ReviewResource;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    /**
     * Product search: ?q=, ?category= (slug), ?on_sale is reserved for promos.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:80'],
            'category' => ['nullable', 'string', 'max:80'],
            'sort' => ['nullable', 'in:newest,top_rated'],
        ]);

        $term = trim($data['q'] ?? '');

        $query = Product::query()
            ->visible()
            ->with(['images', 'variants'])
            ->when($term !== '', function (Builder $q) use ($term) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $term).'%';
                $q->where(fn (Builder $w) => $w->where('name', 'like', $like)->orWhere('description', 'like', $like));
            })
            ->when($data['category'] ?? null, fn (Builder $q, string $slug) => $q->whereHas(
                'category',
                fn (Builder $c) => $c->where('slug', $slug)
            ));

        ($data['sort'] ?? 'newest') === 'top_rated'
            ? $query->orderByDesc('rating_avg')->orderByDesc('rating_count')
            : $query->latest();

        return ProductSummaryResource::collection($query->orderBy('id')->paginate(24));
    }

    public function show(Shop $shop, string $product): ProductResource
    {
        $model = $shop->products()
            ->where('slug', $product)
            ->with(['shop', 'category', 'images', 'variants'])
            ->firstOrFail();

        abort_unless($model->isVisible(), 404);

        return new ProductResource($model);
    }

    /**
     * Reviews for one product: ?rating=1..5, ?filter=with_photos|low (1–3 stars).
     */
    public function reviews(Request $request, Shop $shop, string $product): JsonResponse
    {
        $model = $shop->products()->where('slug', $product)->firstOrFail();
        abort_unless($model->isVisible(), 404);

        $data = $request->validate([
            'rating' => ['nullable', 'integer', 'between:1,5'],
            'filter' => ['nullable', 'in:with_photos,low'],
        ]);

        $query = $model->reviews()
            ->with(['customer', 'photos'])
            ->when($data['rating'] ?? null, fn ($q, $rating) => $q->where('rating', $rating))
            ->when(($data['filter'] ?? null) === 'with_photos', fn ($q) => $q->has('photos'))
            ->when(($data['filter'] ?? null) === 'low', fn ($q) => $q->where('rating', '<=', 3))
            ->latest();

        if ($user = $request->user()) {
            $query->withExists(['helpfulVoters as voted_helpful' => fn ($v) => $v->whereKey($user->id)]);
        }

        $distribution = $model->reviews()
            ->selectRaw('rating, COUNT(*) as total')
            ->groupBy('rating')
            ->pluck('total', 'rating');

        $page = $query->paginate(10);

        return ReviewResource::collection($page)->additional([
            'summary' => [
                'average' => $model->rating_avg,
                'count' => $model->rating_count,
                'distribution' => collect([5, 4, 3, 2, 1])
                    ->mapWithKeys(fn ($stars) => [$stars => (int) ($distribution[$stars] ?? 0)]),
            ],
        ])->response();
    }
}
