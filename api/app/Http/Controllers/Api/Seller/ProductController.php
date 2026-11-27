<?php

namespace App\Http\Controllers\Api\Seller;

use App\Enums\ProductStatus;
use App\Http\Requests\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProductController extends SellerController
{
    /**
     * ?q= (name or SKU), ?filter=active|low_stock|out_of_stock|unpublished
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:80'],
            'filter' => ['nullable', 'in:active,low_stock,out_of_stock,unpublished'],
        ]);

        $term = trim($data['q'] ?? '');

        $query = $this->shop($request)->products()
            ->with(['shop', 'category', 'images', 'variants'])
            ->when($term !== '', function (Builder $q) use ($term) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $term).'%';
                $q->where(fn (Builder $w) => $w->where('name', 'like', $like)->orWhere('sku', 'like', $like));
            });

        match ($data['filter'] ?? null) {
            'active' => $query->where('status', ProductStatus::Published),
            'unpublished' => $query->where('status', ProductStatus::Unpublished),
            'out_of_stock' => $query->where('status', ProductStatus::Published)
                ->whereDoesntHave('variants', fn ($v) => $v->where('stock', '>', 0)),
            'low_stock' => $query->where('status', ProductStatus::Published)
                ->whereHas('variants', fn ($v) => $v->where('stock', '>', 0))
                ->whereRaw('(select coalesce(sum(stock), 0) from product_variants where product_variants.product_id = products.id) <= products.low_stock_threshold'),
            default => null,
        };

        return ProductResource::collection($query->latest()->paginate(20));
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $shop = $this->shop($request);

        $product = DB::transaction(function () use ($request, $shop) {
            $product = new Product($request->safe()->except(['variants', 'images', 'keep_image_ids']));
            $product->slug = $this->uniqueSlug($shop, $request->string('name'));
            $product->shop()->associate($shop);
            $product->save();

            $this->syncVariants($product, $request->validated('variants'));
            $this->storeImages($request, $product);

            return $product;
        });

        return (new ProductResource($product->load(['shop', 'category', 'images', 'variants'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Product $product): ProductResource
    {
        $this->ensureOwned($request, $product);

        return new ProductResource($product->load(['shop', 'category', 'images', 'variants']));
    }

    public function update(ProductRequest $request, Product $product): ProductResource
    {
        $this->ensureOwned($request, $product);

        DB::transaction(function () use ($request, $product) {
            $product->fill($request->safe()->except(['variants', 'images', 'keep_image_ids']));

            if ($product->isDirty('name')) {
                $product->slug = $this->uniqueSlug($product->shop, $product->name, $product->id);
            }

            $product->save();

            if ($request->has('variants')) {
                $this->syncVariants($product, $request->validated('variants'));
            }

            if ($request->has('keep_image_ids')) {
                // Multipart can't send an empty array, so clients send [""] to mean "keep none".
                $keep = array_filter($request->validated('keep_image_ids'), fn ($id) => $id !== null);

                $product->images()->whereNotIn('id', $keep)->get()
                    ->each(function ($image) {
                        Storage::disk(config('shopatok.uploads.disk'))->delete($image->path);
                        $image->delete();
                    });
            }

            $this->storeImages($request, $product);
        });

        return new ProductResource($product->fresh(['shop', 'category', 'images', 'variants']));
    }

    public function destroy(Request $request, Product $product): Response
    {
        $this->ensureOwned($request, $product);

        $product->delete();

        return response()->noContent();
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     */
    private function syncVariants(Product $product, array $rows): void
    {
        $existing = $product->variants()->get()->keyBy('id');
        $keep = [];

        foreach (array_values($rows) as $index => $row) {
            $attributes = [
                'name' => $row['name'],
                'sku' => $row['sku'] ?? null,
                'price_cents' => $row['price_cents'] ?? null,
                'stock' => $row['stock'],
                'sort_order' => $index,
            ];

            if (! empty($row['id'])) {
                $variant = $existing->get($row['id']);

                if (! $variant) {
                    throw ValidationException::withMessages(["variants.{$index}.id" => 'This variant does not belong to the product.']);
                }

                $variant->update($attributes);
                $keep[] = $variant->id;
            } else {
                $keep[] = $product->variants()->create($attributes)->id;
            }
        }

        $product->variants()->whereNotIn('id', $keep)->delete();
    }

    private function storeImages(ProductRequest $request, Product $product): void
    {
        $files = $request->file('images', []);

        if ($files === []) {
            return;
        }

        $current = $product->images()->count();

        if ($current + count($files) > 8) {
            throw ValidationException::withMessages(['images' => 'A product can have at most 8 photos.']);
        }

        foreach ($files as $offset => $file) {
            $product->images()->create([
                'path' => $file->store("products/{$product->id}", config('shopatok.uploads.disk')),
                'sort_order' => $current + $offset,
            ]);
        }
    }

    private function uniqueSlug(Shop $shop, string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'product';
        $slug = $base;
        $n = 2;

        while ($shop->products()->where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = "{$base}-{$n}";
            $n++;
        }

        return $slug;
    }
}
