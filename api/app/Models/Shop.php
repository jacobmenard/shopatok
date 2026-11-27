<?php

namespace App\Models;

use App\Enums\ShopStatus;
use App\Models\Concerns\ResolvesStorageUrls;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Shop extends Model
{
    use HasFactory, ResolvesStorageUrls;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
        'rating_avg' => 0,
        'rating_count' => 0,
        'followers_count' => 0,
    ];

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'description',
        'logo_path',
        'banner_path',
        'street',
        'barangay',
        'city',
        'province',
        'zip',
        'landmark',
        'pickup_hours',
        'contact_mobile',
    ];

    protected function casts(): array
    {
        return [
            'status' => ShopStatus::class,
            'rating_avg' => 'float',
            'approved_at' => 'datetime',
            'owner_id' => 'integer',
            'rating_count' => 'integer',
            'followers_count' => 'integer',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(ProductReview::class);
    }

    public function followers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'shop_follows')->withPivot('created_at');
    }

    /**
     * @param  Builder<Shop>  $query
     */
    public function scopeApproved(Builder $query): void
    {
        $query->where('status', ShopStatus::Approved);
    }

    public function isApproved(): bool
    {
        return $this->status === ShopStatus::Approved;
    }

    public function pickupAddress(): string
    {
        return collect([$this->street, 'Brgy. '.$this->barangay, $this->city, $this->province, $this->zip])
            ->filter()
            ->implode(', ');
    }

    public function logoUrl(): ?string
    {
        return $this->storageUrl($this->logo_path);
    }

    public function bannerUrl(): ?string
    {
        return $this->storageUrl($this->banner_path);
    }
}
