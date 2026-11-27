<?php

namespace App\Providers;

use App\Models\Comment;
use App\Models\Order;
use App\Models\Post;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Model::preventSilentlyDiscardingAttributes(! $this->app->isProduction());

        Relation::enforceMorphMap([
            'user' => User::class,
            'shop' => Shop::class,
            'product' => Product::class,
            'post' => Post::class,
            'comment' => Comment::class,
            'order' => Order::class,
            'review' => ProductReview::class,
        ]);

        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));

        RateLimiter::for('views', fn (Request $request) => Limit::perMinute(120)
            ->by($request->user()?->id ?: $request->ip()));

        RateLimiter::for('comments', fn (Request $request) => Limit::perMinute(10)
            ->by($request->user()?->id ?: $request->ip()));

        // Guessing a transaction code: 5 tries per order per minute. Throttling runs
        // before route model binding, so the parameter may still be the raw id.
        RateLimiter::for('pickup-code', function (Request $request) {
            $order = $request->route('order');
            $orderKey = $order instanceof Model ? $order->getKey() : $order;

            return Limit::perMinute(5)->by(($request->user()?->id ?: $request->ip()).':'.$orderKey);
        });
    }
}
