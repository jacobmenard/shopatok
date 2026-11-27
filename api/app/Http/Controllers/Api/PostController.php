<?php

namespace App\Http\Controllers\Api;

use App\Enums\CommentStatus;
use App\Http\Controllers\Api\Concerns\LoadsPostCards;
use App\Http\Controllers\Controller;
use App\Http\Resources\CommentResource;
use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Services\FeedRanking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class PostController extends Controller
{
    use LoadsPostCards;

    public function show(Request $request, int $post): PostResource
    {
        $model = $this->withPostCardData(Post::query()->fromApprovedShops(), $request->user())
            ->findOrFail($post);

        return new PostResource($model);
    }

    /**
     * Called by clients when a post is actually seen (on screen), not on every list load.
     */
    public function recordView(Request $request, Post $post, FeedRanking $ranking): JsonResponse
    {
        $this->ensureVisible($post);

        $viewerKey = $request->user()
            ? 'u:'.$request->user()->id
            : 'g:'.hash('sha256', $request->ip().'|'.$request->userAgent());

        $counted = $ranking->recordView($post, $viewerKey);

        return response()->json(['counted' => $counted, 'view_count' => $post->fresh()->view_count]);
    }

    public function like(Request $request, Post $post): JsonResponse
    {
        $this->ensureVisible($post);

        DB::transaction(function () use ($request, $post) {
            $changes = $post->likers()->syncWithoutDetaching([$request->user()->id => ['created_at' => now()]]);

            if ($changes['attached'] !== []) {
                $post->increment('likes_count');
            }
        });

        return response()->json(['liked' => true, 'likes_count' => $post->fresh()->likes_count]);
    }

    public function unlike(Request $request, Post $post): JsonResponse
    {
        $this->ensureVisible($post);

        DB::transaction(function () use ($request, $post) {
            if ($post->likers()->detach($request->user()->id) > 0) {
                $post->decrement('likes_count');
            }
        });

        return response()->json(['liked' => false, 'likes_count' => $post->fresh()->likes_count]);
    }

    public function comments(Post $post): AnonymousResourceCollection
    {
        $this->ensureVisible($post);

        $post->load('shop');

        $comments = $post->comments()
            ->whereNull('parent_id')
            ->where('status', CommentStatus::Visible)
            ->with([
                'user',
                'replies' => fn ($q) => $q->where('status', CommentStatus::Visible)->with('user'),
            ])
            ->latest()
            ->paginate(20);

        $comments->each(fn ($comment) => $comment->setRelation('post', $post)
            ->replies->each(fn ($reply) => $reply->setRelation('post', $post)));

        return CommentResource::collection($comments);
    }

    public function comment(Request $request, Post $post): CommentResource
    {
        $this->ensureVisible($post);

        $data = $request->validate([
            'body' => ['required', 'string', 'max:1000'],
            'parent_id' => ['nullable', 'integer'],
        ]);

        if (isset($data['parent_id'])) {
            $parent = $post->comments()->whereNull('parent_id')->findOrFail($data['parent_id']);
            $data['parent_id'] = $parent->id;
        }

        $comment = DB::transaction(function () use ($request, $post, $data) {
            $comment = $post->comments()->make($data);
            $comment->user()->associate($request->user());
            $comment->save();
            $post->increment('comments_count');

            return $comment;
        });

        $comment->setRelation('post', $post->load('shop'))->load('user');

        return new CommentResource($comment);
    }

    private function ensureVisible(Post $post): void
    {
        abort_unless($post->shop->isApproved(), 404);
    }
}
