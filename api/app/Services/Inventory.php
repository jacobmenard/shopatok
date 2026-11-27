<?php

namespace App\Services;

use App\Models\Order;
use App\Models\ProductVariant;

final class Inventory
{
    /**
     * Return a cancelled order's units to stock, skipping variants that were deleted.
     */
    public static function restock(Order $order): void
    {
        $order->loadMissing('items');

        foreach ($order->items as $item) {
            if ($item->product_variant_id) {
                ProductVariant::whereKey($item->product_variant_id)->increment('stock', $item->quantity);
            }
        }
    }
}
