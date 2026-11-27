<?php

namespace App\Http\Controllers\Api\Seller;

use App\Http\Controllers\Controller;
use App\Models\Shop;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

abstract class SellerController extends Controller
{
    /**
     * The signed-in seller's shop (set by the EnsureUserHasShop middleware).
     */
    protected function shop(Request $request): Shop
    {
        return $request->attributes->get('shop');
    }

    /**
     * 404 (not 403) for records of other shops, so ids can't be probed.
     */
    protected function ensureOwned(Request $request, Model $model): void
    {
        abort_unless($model->getAttribute('shop_id') === $this->shop($request)->id, 404);
    }
}
