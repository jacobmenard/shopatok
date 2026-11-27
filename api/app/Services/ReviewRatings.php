<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductReview;
use App\Models\Shop;

/**
 * Keeps the cached rating average and count on products and shops in step
 * with their reviews, so listing pages don't aggregate on every request.
 */
class ReviewRatings
{
    public function refresh(Product $product): void
    {
        $this->apply($product, ProductReview::where('product_id', $product->id));
        $this->apply($product->shop, ProductReview::where('shop_id', $product->shop_id));
    }

    private function apply(Product|Shop $model, $query): void
    {
        $stats = $query->selectRaw('COUNT(*) as total, AVG(rating) as average')->first();

        $model->forceFill([
            'rating_count' => (int) $stats->total,
            'rating_avg' => $stats->total ? round((float) $stats->average, 1) : 0,
        ])->saveQuietly();
    }
}
