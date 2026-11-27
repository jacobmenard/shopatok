<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\OrderItem;
use App\Models\ProductReview;
use App\Services\ReviewRatings;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReviewController extends Controller
{
    /**
     * Review one item the customer received. One review per order item.
     */
    public function store(StoreReviewRequest $request, OrderItem $orderItem, ReviewRatings $ratings): JsonResponse
    {
        $order = $orderItem->order;

        abort_unless($order->customer_id === $request->user()->id, 404);
        abort_unless($order->status === OrderStatus::Delivered, 422, 'You can review an item once it is delivered.');
        abort_if($orderItem->product_id === null, 422, 'This product no longer exists.');
        abort_if($orderItem->review()->exists(), 422, 'You already reviewed this item.');

        $review = DB::transaction(function () use ($request, $orderItem, $order, $ratings) {
            $review = new ProductReview($request->safe()->only(['rating', 'body', 'tags', 'is_anonymous']));
            $review->orderItem()->associate($orderItem);
            $review->product_id = $orderItem->product_id;
            $review->shop_id = $order->shop_id;
            $review->customer_id = $order->customer_id;
            $review->variant_name = $orderItem->variant_name;
            $review->save();

            foreach ($request->file('photos', []) as $index => $photo) {
                $review->photos()->create([
                    'path' => $photo->store("reviews/{$review->id}", config('shopatok.uploads.disk')),
                    'sort_order' => $index,
                ]);
            }

            $ratings->refresh($orderItem->product);

            return $review;
        });

        return (new ReviewResource($review->load(['customer', 'photos', 'product'])))
            ->response()
            ->setStatusCode(201);
    }

    public function markHelpful(Request $request, ProductReview $review): JsonResponse
    {
        abort_if($review->customer_id === $request->user()->id, 422, "You can't vote on your own review.");

        DB::transaction(function () use ($request, $review) {
            $changes = $review->helpfulVoters()->syncWithoutDetaching([$request->user()->id => ['created_at' => now()]]);

            if ($changes['attached'] !== []) {
                $review->increment('helpful_count');
            }
        });

        return response()->json(['voted_helpful' => true, 'helpful_count' => $review->fresh()->helpful_count]);
    }

    public function unmarkHelpful(Request $request, ProductReview $review): JsonResponse
    {
        DB::transaction(function () use ($request, $review) {
            if ($review->helpfulVoters()->detach($request->user()->id) > 0) {
                $review->decrement('helpful_count');
            }
        });

        return response()->json(['voted_helpful' => false, 'helpful_count' => $review->fresh()->helpful_count]);
    }
}
