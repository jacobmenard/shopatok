<?php

namespace App\Http\Controllers\Api\Seller;

use App\Http\Resources\ReviewResource;
use App\Models\ProductReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ReviewController extends SellerController
{
    /**
     * ?product_id=, ?filter=needs_reply|low
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'product_id' => ['nullable', 'integer'],
            'filter' => ['nullable', 'in:needs_reply,low'],
        ]);

        $reviews = $this->shop($request)->reviews()
            ->with(['customer', 'photos', 'product'])
            ->when($data['product_id'] ?? null, fn ($q, $id) => $q->where('product_id', $id))
            ->when(($data['filter'] ?? null) === 'needs_reply', fn ($q) => $q->whereNull('shop_replied_at'))
            ->when(($data['filter'] ?? null) === 'low', fn ($q) => $q->where('rating', '<=', 3))
            ->latest()
            ->paginate(20);

        return ReviewResource::collection($reviews);
    }

    /**
     * Rating, review count and replies outstanding for each product.
     */
    public function summary(Request $request): JsonResponse
    {
        $shop = $this->shop($request);

        $products = $shop->products()
            ->where('rating_count', '>', 0)
            ->with('images')
            ->withCount(['reviews as needs_reply_count' => fn ($q) => $q->whereNull('shop_replied_at')])
            ->orderByDesc('rating_count')
            ->get()
            ->map(fn ($product) => [
                'id' => $product->id,
                'slug' => $product->slug,
                'name' => $product->name,
                'image_url' => $product->images->first()?->url(),
                'rating' => ['average' => $product->rating_avg, 'count' => $product->rating_count],
                'needs_reply_count' => $product->needs_reply_count,
            ]);

        return response()->json([
            'shop_rating' => ['average' => $shop->rating_avg, 'count' => $shop->rating_count],
            'needs_reply_total' => $products->sum('needs_reply_count'),
            'products' => $products,
        ]);
    }

    public function reply(Request $request, ProductReview $review): ReviewResource
    {
        $this->ensureOwned($request, $review);
        abort_if($review->shop_replied_at !== null, 422, 'You already replied to this review.');

        $data = $request->validate(['body' => ['required', 'string', 'max:1000']]);

        $review->forceFill(['shop_reply' => $data['body'], 'shop_replied_at' => now()])->save();

        return new ReviewResource($review->load(['customer', 'photos', 'product']));
    }

    public function report(Request $request, ProductReview $review): JsonResponse
    {
        $this->ensureOwned($request, $review);

        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);

        $review->reports()->firstOrCreate(
            ['reporter_id' => $request->user()->id],
            ['reason' => $data['reason']],
        );

        return response()->json(['reported' => true], 201);
    }
}
