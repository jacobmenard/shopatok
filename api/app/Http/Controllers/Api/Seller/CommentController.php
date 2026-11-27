<?php

namespace App\Http\Controllers\Api\Seller;

use App\Enums\CommentStatus;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CommentController extends SellerController
{
    public function update(Request $request, Comment $comment): CommentResource
    {
        $this->ensureOwned($request, $comment->post);

        $data = $request->validate(['status' => ['required', Rule::enum(CommentStatus::class)]]);
        $comment->forceFill(['status' => $data['status']])->save();

        return new CommentResource($comment->load('user'));
    }

    public function reply(Request $request, Comment $comment): CommentResource
    {
        $post = $comment->post;
        $this->ensureOwned($request, $post);
        abort_if($comment->parent_id !== null, 422, 'Reply to the original comment instead.');

        $data = $request->validate(['body' => ['required', 'string', 'max:1000']]);

        $reply = DB::transaction(function () use ($request, $post, $comment, $data) {
            $reply = $post->comments()->make(['body' => $data['body'], 'parent_id' => $comment->id]);
            $reply->user()->associate($request->user());
            $reply->save();
            $post->increment('comments_count');

            return $reply;
        });

        $reply->setRelation('post', $post->load('shop'))->load('user');

        return new CommentResource($reply);
    }

    public function destroy(Request $request, Comment $comment): Response
    {
        $post = $comment->post;
        $this->ensureOwned($request, $post);

        DB::transaction(function () use ($post, $comment) {
            $removed = 1 + $comment->replies()->count();
            $comment->delete();
            $post->decrement('comments_count', min($removed, $post->comments_count));
        });

        return response()->noContent();
    }
}
