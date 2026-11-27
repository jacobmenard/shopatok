<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductVariant extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'sku', 'price_cents', 'stock', 'sort_order'];

    protected function casts(): array
    {
        return [
            'price_cents' => 'integer',
            'stock' => 'integer',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * The shop's own price for this variant, before the platform fee.
     */
    public function shopPriceCents(): int
    {
        return $this->price_cents ?? $this->product->base_price_cents;
    }
}
