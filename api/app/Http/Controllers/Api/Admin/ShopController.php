<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\ShopStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ShopResource;
use App\Models\Shop;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class ShopController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate(['status' => ['nullable', Rule::enum(ShopStatus::class)]]);

        return ShopResource::collection(
            Shop::query()
                ->with('category')
                ->when($data['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
                ->latest()
                ->paginate(30)
        );
    }

    public function update(Request $request, Shop $shop): ShopResource
    {
        $data = $request->validate(['status' => ['required', Rule::enum(ShopStatus::class)]]);
        $status = ShopStatus::from($data['status']);

        $shop->forceFill([
            'status' => $status,
            'approved_at' => $status === ShopStatus::Approved ? ($shop->approved_at ?? now()) : $shop->approved_at,
        ])->save();

        return new ShopResource($shop->load('category'));
    }
}
