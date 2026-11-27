<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartItemResource;
use App\Models\CartItem;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = $request->user()->cartItems()
            ->with('variant.product.shop', 'variant.product.images')
            ->latest()
            ->get();

        $resources = CartItemResource::collection($items)->resolve($request);

        return response()->json([
            'data' => $resources,
            'summary' => [
                'items_count' => $items->sum('quantity'),
                'shops_count' => $items->pluck('variant.product.shop_id')->unique()->count(),
                'subtotal_cents' => collect($resources)->sum('line_total_cents'),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'variant_id' => ['required', 'integer'],
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $variant = ProductVariant::with('product.shop')->findOrFail($data['variant_id']);
        abort_unless($variant->product->isVisible(), 404);

        if ($variant->product->shop->owner_id === $request->user()->id) {
            throw ValidationException::withMessages(['variant_id' => "You can't buy from your own shop."]);
        }

        $item = $request->user()->cartItems()->firstOrNew(['product_variant_id' => $variant->id]);
        $quantity = ($item->exists ? $item->quantity : 0) + $data['quantity'];
        $this->assertStock($variant, $quantity);

        $item->quantity = $quantity;
        $item->save();

        return $this->index($request)->setStatusCode(201);
    }

    public function update(Request $request, CartItem $cartItem): JsonResponse
    {
        abort_unless($cartItem->user_id === $request->user()->id, 404);

        $data = $request->validate(['quantity' => ['required', 'integer', 'min:1', 'max:99']]);
        $this->assertStock($cartItem->variant, $data['quantity']);

        $cartItem->update($data);

        return $this->index($request);
    }

    public function destroy(Request $request, CartItem $cartItem): Response
    {
        abort_unless($cartItem->user_id === $request->user()->id, 404);

        $cartItem->delete();

        return response()->noContent();
    }

    private function assertStock(ProductVariant $variant, int $quantity): void
    {
        if ($variant->stock < $quantity) {
            throw ValidationException::withMessages([
                'quantity' => $variant->stock > 0
                    ? "Only {$variant->stock} left in {$variant->name}."
                    : "{$variant->name} is out of stock.",
            ]);
        }
    }
}
