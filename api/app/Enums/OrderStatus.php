<?php

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Confirmed = 'confirmed';
    case ReadyForPickup = 'ready_for_pickup';
    case PickedUp = 'picked_up';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    /**
     * @return list<self>
     */
    public function allowedNext(): array
    {
        return match ($this) {
            self::Pending => [self::Confirmed, self::Cancelled],
            self::Confirmed => [self::ReadyForPickup, self::Cancelled],
            self::ReadyForPickup => [self::PickedUp],
            self::PickedUp => [self::Delivered],
            self::Delivered, self::Cancelled => [],
        };
    }

    public function canTransitionTo(self $next): bool
    {
        return in_array($next, $this->allowedNext(), true);
    }

    public function timestampColumn(): ?string
    {
        return match ($this) {
            self::Confirmed => 'confirmed_at',
            self::ReadyForPickup => 'ready_at',
            self::PickedUp => 'picked_up_at',
            self::Delivered => 'delivered_at',
            self::Cancelled => 'cancelled_at',
            self::Pending => null,
        };
    }
}
