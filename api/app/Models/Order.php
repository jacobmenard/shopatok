<?php

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Exceptions\InvalidOrderTransition;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
        'payment_status' => 'unpaid',
        'discount_cents' => 0,
    ];

    protected $fillable = [
        'order_no',
        'transaction_code',
        'shop_id',
        'customer_name',
        'customer_mobile',
        'subtotal_cents',
        'discount_cents',
        'platform_fee_cents',
        'total_cents',
        'payment_method',
        'payment_status',
    ];

    /**
     * The transaction code is a secret between the customer and their rider.
     *
     * @var list<string>
     */
    protected $hidden = ['transaction_code'];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'payment_method' => PaymentMethod::class,
            'payment_status' => PaymentStatus::class,
            'confirmed_at' => 'datetime',
            'ready_at' => 'datetime',
            'picked_up_at' => 'datetime',
            'delivered_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'customer_id' => 'integer',
            'shop_id' => 'integer',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * Move the order to the next status, stamping the matching timestamp.
     *
     * @throws InvalidOrderTransition
     */
    public function transitionTo(OrderStatus $next, ?string $cancelReason = null): void
    {
        if (! $this->status->canTransitionTo($next)) {
            throw new InvalidOrderTransition($this->status, $next);
        }

        $this->status = $next;

        if ($column = $next->timestampColumn()) {
            $this->{$column} = now();
        }

        if ($next === OrderStatus::Cancelled) {
            $this->cancel_reason = $cancelReason;
        }

        if ($next === OrderStatus::Delivered && $this->payment_method === PaymentMethod::CashOnDelivery) {
            $this->payment_status = PaymentStatus::Paid;
        }

        $this->save();
    }
}
