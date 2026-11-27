<?php

use App\Services\FeedRanking;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('shopatok:rank-feed', function (FeedRanking $ranking) {
    $count = $ranking->refresh();
    $this->info("Re-ranked {$count} posts.");
})->purpose('Recompute feed trending scores from recent views and engagement');

Schedule::command('shopatok:rank-feed')->everyFifteenMinutes()->withoutOverlapping();
