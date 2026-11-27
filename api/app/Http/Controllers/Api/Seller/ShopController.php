<?php

namespace App\Http\Controllers\Api\Seller;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Http\Requests\ShopRequest;
use App\Http\Resources\ShopResource;
use App\Models\Shop;
use App\Services\PostQuota;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ShopController extends SellerController
{
    /**
     * Open a shop. It starts as pending until an admin approves it.
     */
    public function store(ShopRequest $request): JsonResponse
    {
        $user = $request->user();
        abort_if($user->shop()->exists(), 422, 'You already have a shop.');

        $shop = DB::transaction(function () use ($request, $user) {
            $shop = new Shop($request->safe()->except(['logo', 'banner']));
            $shop->slug = $this->uniqueSlug($request->string('name'));
            $shop->owner()->associate($user);
            $this->storeImages($request, $shop);
            $shop->save();

            if ($user->role === UserRole::Customer) {
                $user->forceFill(['role' => UserRole::Seller])->save();
            }

            return $shop;
        });

        return (new ShopResource($shop->load('category')))->response()->setStatusCode(201);
    }

    public function show(Request $request): ShopResource
    {
        return new ShopResource($this->shop($request)->load('category')->loadCount(['products', 'posts']));
    }

    public function update(ShopRequest $request): ShopResource
    {
        $shop = $this->shop($request);
        $shop->fill($request->safe()->except(['logo', 'banner']));
        $this->storeImages($request, $shop);
        $shop->save();

        return new ShopResource($shop->load('category'));
    }

    public function dashboard(Request $request, PostQuota $quota): JsonResponse
    {
        $shop = $this->shop($request);
        $startOfDay = now(config('shopatok.timezone'))->startOfDay()->utc();

        $today = $shop->orders()
            ->where('created_at', '>=', $startOfDay)
            ->where('status', '!=', OrderStatus::Cancelled)
            ->selectRaw('COUNT(*) as orders, COALESCE(SUM(total_cents), 0) as sales, COALESCE(SUM(platform_fee_cents), 0) as fees')
            ->first();

        $itemsSoldToday = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.shop_id', $shop->id)
            ->where('orders.created_at', '>=', $startOfDay)
            ->where('orders.status', '!=', OrderStatus::Cancelled->value)
            ->sum('order_items.quantity');

        $needsAction = $shop->orders()
            ->whereIn('status', [OrderStatus::Pending, OrderStatus::Confirmed, OrderStatus::ReadyForPickup])
            ->count();

        return response()->json([
            'shop' => ['id' => $shop->id, 'name' => $shop->name, 'status' => $shop->status->value],
            'today' => [
                'orders' => (int) $today->orders,
                'items_sold' => (int) $itemsSoldToday,
                'sales_cents' => (int) $today->sales,
                'platform_fees_cents' => (int) $today->fees,
                'earnings_cents' => (int) $today->sales - (int) $today->fees,
            ],
            'orders_needing_action' => $needsAction,
            'reviews_needing_reply' => $shop->reviews()->whereNull('shop_replied_at')->count(),
            'posts' => [
                'limit' => $quota->limit(),
                'remaining_today' => $quota->remainingToday($shop),
                'resets_at' => $quota->resetsAt()->toIso8601String(),
            ],
            'rating' => ['average' => $shop->rating_avg, 'count' => $shop->rating_count],
        ]);
    }

    private function storeImages(ShopRequest $request, Shop $shop): void
    {
        $disk = config('shopatok.uploads.disk');

        if ($request->hasFile('logo')) {
            $shop->logo_path = $request->file('logo')->store('shops/logos', $disk);
        }

        if ($request->hasFile('banner')) {
            $shop->banner_path = $request->file('banner')->store('shops/banners', $disk);
        }
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'shop';
        $slug = $base;
        $n = 2;

        while (Shop::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$n}";
            $n++;
        }

        return $slug;
    }
}
