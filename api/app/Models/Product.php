<?php

namespace App\Models;

use App\Enums\ProductStatus;
use App\Enums\ShopStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'published',
        'low_stock_threshold' => 5,
        'rating_avg' => 0,
        'rating_count' => 0,
    ];

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'description',
        'base_price_cents',
        'sku',
        'status',
        'low_stock_threshold',
    ];

    protected function casts(): array
    {
        return [
            'status' => ProductStatus::class,
            'base_price_cents' => 'integer',
            'rating_avg' => 'float',
            'shop_id' => 'integer',
            'rating_count' => 'integer',
        ];
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class)->orderBy('sort_order');
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('sort_order');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(ProductReview::class);
    }

    public function posts(): BelongsToMany
    {
        return $this->belongsToMany(Post::class);
    }

    /**
     * Products customers may see: published, from an approved shop.
     *
     * @param  Builder<Product>  $query
     */
    public function scopeVisible(Builder $query): void
    {
        $query->where('status', ProductStatus::Published)
            ->whereHas('shop', fn (Builder $shop) => $shop->where('status', ShopStatus::Approved));
    }

    public function isVisible(): bool
    {
        return $this->status === ProductStatus::Published && $this->shop->isApproved();
    }
}
