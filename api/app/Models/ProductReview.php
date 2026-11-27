<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class ProductReview extends Model
{
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'is_anonymous' => false,
        'helpful_count' => 0,
    ];

    protected $fillable = ['rating', 'body', 'tags', 'is_anonymous'];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'tags' => 'array',
            'is_anonymous' => 'boolean',
            'shop_replied_at' => 'datetime',
            'customer_id' => 'integer',
            'shop_id' => 'integer',
            'product_id' => 'integer',
            'helpful_count' => 'integer',
        ];
    }

    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function photos(): HasMany
    {
        return $this->hasMany(ReviewPhoto::class)->orderBy('sort_order');
    }

    public function helpfulVoters(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'review_helpful_votes')->withPivot('created_at');
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(Report::class, 'reportable');
    }

    public function displayName(): string
    {
        $name = $this->customer->name;

        if (! $this->is_anonymous) {
            return $name;
        }

        return mb_substr($name, 0, 1).'***'.mb_substr($name, -1);
    }
}
