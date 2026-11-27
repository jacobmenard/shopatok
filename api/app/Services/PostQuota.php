<?php

namespace App\Services;

use App\Models\Shop;
use Illuminate\Support\Carbon;

/**
 * Each shop may publish a fixed number of posts per business day.
 * The day starts at 00:00 in the business timezone (Asia/Manila).
 */
class PostQuota
{
    public function limit(): int
    {
        return (int) config('shopatok.daily_post_limit');
    }

    public function usedToday(Shop $shop): int
    {
        return $shop->posts()
            ->withTrashed()
            ->where('published_at', '>=', $this->startOfToday())
            ->count();
    }

    public function remainingToday(Shop $shop): int
    {
        return max(0, $this->limit() - $this->usedToday($shop));
    }

    public function resetsAt(): Carbon
    {
        return $this->startOfToday()->addDay();
    }

    private function startOfToday(): Carbon
    {
        return now(config('shopatok.timezone'))->startOfDay()->utc();
    }
}
