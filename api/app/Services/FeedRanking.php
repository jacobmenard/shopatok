<?php

namespace App\Services;

use App\Models\Post;
use App\Models\PostView;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Posts with more recent visits rank higher, but age pulls every post down
 * so new posts still surface ("most visited, balanced with date posted").
 */
class FeedRanking
{
    /**
     * Count at most one view per viewer per post per business day.
     */
    public function recordView(Post $post, string $viewerKey): bool
    {
        $inserted = PostView::query()->insertOrIgnore([
            'post_id' => $post->id,
            'viewer_key' => $viewerKey,
            'viewed_on' => now(config('shopatok.timezone'))->toDateString(),
            'created_at' => now(),
        ]);

        if ($inserted === 0) {
            return false;
        }

        $post->increment('view_count');

        return true;
    }

    public function score(int $recentViews, int $likes, int $comments, Carbon $publishedAt, ?Carbon $now = null): float
    {
        $ageHours = max(0, $publishedAt->diffInMinutes($now ?? now()) / 60);
        $engagement = $recentViews + (2 * $likes) + (3 * $comments) + 1;

        return $engagement / pow($ageHours + 2, (float) config('shopatok.feed.gravity'));
    }

    /**
     * Recompute trending scores for every post still eligible for the feed.
     */
    public function refresh(): int
    {
        $since = now()->subDays((int) config('shopatok.feed.max_age_days'));
        $viewWindow = now(config('shopatok.timezone'))
            ->subDays((int) config('shopatok.feed.view_window_days'))
            ->toDateString();
        $updated = 0;

        Post::query()
            ->where('published_at', '>=', $since)
            ->withCount(['views as recent_views' => fn ($q) => $q->where('viewed_on', '>=', $viewWindow)])
            ->chunkById(500, function ($posts) use (&$updated) {
                DB::transaction(function () use ($posts, &$updated) {
                    foreach ($posts as $post) {
                        $post->forceFill([
                            'trending_score' => $this->score(
                                (int) $post->recent_views,
                                $post->likes_count,
                                $post->comments_count,
                                $post->published_at,
                            ),
                        ])->saveQuietly();
                        $updated++;
                    }
                });
            });

        return $updated;
    }
}
