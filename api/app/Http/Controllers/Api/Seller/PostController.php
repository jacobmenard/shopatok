<?php

namespace App\Http\Controllers\Api\Seller;

use App\Http\Requests\StorePostRequest;
use App\Http\Resources\CommentResource;
use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Services\FeedRanking;
use App\Services\PostQuota;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PostController extends SellerController
{
    /**
     * ?sort=newest|most_viewed
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['sort' => ['nullable', 'in:newest,most_viewed']]);

        $query = $this->shop($request)->posts()
            ->with(['shop', 'media', 'products.images', 'products.variants'])
            ->withCount(['comments as unanswered_count' => fn ($c) => $c
                ->whereNull('parent_id')
                ->where('status', 'visible')
                ->whereDoesntHave('replies', fn ($r) => $r->where('user_id', $request->user()->id))]);

        $request->input('sort') === 'most_viewed'
            ? $query->orderByDesc('view_count')
            : $query->latest('published_at');

        return PostResource::collection($query->paginate(20))->additional([
            'meta' => ['quota' => $this->quotaPayload($request, app(PostQuota::class))],
        ]);
    }

    public function quota(Request $request, PostQuota $quota): JsonResponse
    {
        return response()->json($this->quotaPayload($request, $quota));
    }

    public function store(StorePostRequest $request, PostQuota $quota, FeedRanking $ranking): JsonResponse
    {
        $shop = $this->shop($request);
        abort_unless($shop->isApproved(), 403, 'Your shop must be approved before you can post.');

        $productIds = $request->validated('product_ids', []);
        $owned = $shop->products()->whereIn('id', $productIds)->pluck('id');

        if ($owned->count() !== count($productIds)) {
            throw ValidationException::withMessages(['product_ids' => 'You can only tag your own products.']);
        }

        // Serialise posting per shop so two quick requests can't both take the last slot.
        $post = Cache::lock("shop:{$shop->id}:posting", 10)->block(5, function () use ($request, $shop, $quota, $ranking, $owned) {
            if ($quota->remainingToday($shop) === 0) {
                throw ValidationException::withMessages([
                    'quota' => "You've used all {$quota->limit()} posts for today. New posts open at 12:00 midnight.",
                ]);
            }

            return DB::transaction(function () use ($request, $shop, $ranking, $owned) {
                $post = $shop->posts()->create([
                    'caption' => $request->validated('caption'),
                    'published_at' => now(),
                ]);

                foreach ($request->file('media') as $index => $file) {
                    $post->media()->create([
                        'type' => str_starts_with((string) $file->getMimeType(), 'video/') ? 'video' : 'image',
                        'path' => $file->store("posts/{$post->id}", config('shopatok.uploads.disk')),
                        'sort_order' => $index,
                    ]);
                }

                $post->products()->sync($owned);
                $post->forceFill(['trending_score' => $ranking->score(0, 0, 0, $post->published_at)])->saveQuietly();

                return $post;
            });
        });

        return (new PostResource($post->load(['shop', 'media', 'products.images', 'products.variants'])))
            ->additional(['meta' => ['quota' => $this->quotaPayload($request, $quota)]])
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(Request $request, Post $post): Response
    {
        $this->ensureOwned($request, $post);

        // Soft delete: a deleted post still counts toward today's limit.
        $post->delete();

        return response()->noContent();
    }

    /**
     * All top-level comments on one of the shop's posts, hidden ones included.
     */
    public function comments(Request $request, Post $post): AnonymousResourceCollection
    {
        $this->ensureOwned($request, $post);
        $post->load('shop');

        $comments = $post->comments()
            ->whereNull('parent_id')
            ->with(['user', 'replies.user'])
            ->latest()
            ->paginate(30);

        $comments->each(fn ($comment) => $comment->setRelation('post', $post)
            ->replies->each(fn ($reply) => $reply->setRelation('post', $post)));

        return CommentResource::collection($comments);
    }

    private function quotaPayload(Request $request, PostQuota $quota): array
    {
        return [
            'limit' => $quota->limit(),
            'remaining_today' => $quota->remainingToday($this->shop($request)),
            'resets_at' => $quota->resetsAt()->toIso8601String(),
        ];
    }
}
