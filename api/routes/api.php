<?php

use App\Http\Controllers\Api\Admin\ShopController as AdminShopController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\FeedController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PostController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\Seller\CommentController as SellerCommentController;
use App\Http\Controllers\Api\Seller\OrderController as SellerOrderController;
use App\Http\Controllers\Api\Seller\PostController as SellerPostController;
use App\Http\Controllers\Api\Seller\ProductController as SellerProductController;
use App\Http\Controllers\Api\Seller\ReviewController as SellerReviewController;
use App\Http\Controllers\Api\Seller\ShopController as SellerShopController;
use App\Http\Controllers\Api\Seller\TourController as SellerTourController;
use App\Http\Controllers\Api\ShopController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    // Public — personalised when a bearer token is sent.
    Route::middleware('auth.optional')->group(function () {
        Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:auth');
        Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:auth');

        Route::get('categories', [CategoryController::class, 'index']);
        Route::get('feed', [FeedController::class, 'index']);

        Route::get('posts/{post}', [PostController::class, 'show'])->whereNumber('post');
        Route::post('posts/{post}/view', [PostController::class, 'recordView'])->middleware('throttle:views');
        Route::get('posts/{post}/comments', [PostController::class, 'comments']);

        Route::get('shops', [ShopController::class, 'index']);
        Route::get('shops/{shop}', [ShopController::class, 'show']);
        Route::get('shops/{shop}/products', [ShopController::class, 'products']);
        Route::get('shops/{shop}/posts', [ShopController::class, 'posts']);
        Route::get('shops/{shop}/products/{product}', [ProductController::class, 'show']);
        Route::get('shops/{shop}/products/{product}/reviews', [ProductController::class, 'reviews']);

        Route::get('products', [ProductController::class, 'index']);
    });

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateMe']);

        Route::post('posts/{post}/like', [PostController::class, 'like']);
        Route::delete('posts/{post}/like', [PostController::class, 'unlike']);
        Route::post('posts/{post}/comments', [PostController::class, 'comment'])->middleware('throttle:comments');

        Route::post('shops/{shop}/follow', [ShopController::class, 'follow']);
        Route::delete('shops/{shop}/follow', [ShopController::class, 'unfollow']);

        Route::get('cart', [CartController::class, 'index']);
        Route::post('cart/items', [CartController::class, 'store']);
        Route::patch('cart/items/{cartItem}', [CartController::class, 'update']);
        Route::delete('cart/items/{cartItem}', [CartController::class, 'destroy']);
        Route::post('checkout', [CheckoutController::class, 'store']);

        Route::get('orders', [OrderController::class, 'index']);
        Route::get('orders/{order}', [OrderController::class, 'show']);
        Route::post('orders/{order}/cancel', [OrderController::class, 'cancel']);

        Route::post('order-items/{orderItem}/review', [ReviewController::class, 'store']);
        Route::post('reviews/{review}/helpful', [ReviewController::class, 'markHelpful']);
        Route::delete('reviews/{review}/helpful', [ReviewController::class, 'unmarkHelpful']);

        // Opening a shop is the one seller action that doesn't need an existing shop.
        Route::post('seller/shop', [SellerShopController::class, 'store']);

        Route::prefix('seller')->middleware('seller')->group(function () {
            Route::get('shop', [SellerShopController::class, 'show']);
            Route::patch('shop', [SellerShopController::class, 'update']);
            Route::get('dashboard', [SellerShopController::class, 'dashboard']);
            Route::post('tour/complete', [SellerTourController::class, 'complete']);

            Route::apiResource('products', SellerProductController::class);

            Route::get('posts', [SellerPostController::class, 'index']);
            Route::get('posts/quota', [SellerPostController::class, 'quota']);
            Route::post('posts', [SellerPostController::class, 'store']);
            Route::delete('posts/{post}', [SellerPostController::class, 'destroy']);
            Route::get('posts/{post}/comments', [SellerPostController::class, 'comments']);

            Route::patch('comments/{comment}', [SellerCommentController::class, 'update']);
            Route::post('comments/{comment}/reply', [SellerCommentController::class, 'reply']);
            Route::delete('comments/{comment}', [SellerCommentController::class, 'destroy']);

            Route::get('orders', [SellerOrderController::class, 'index']);
            Route::get('orders/{order}', [SellerOrderController::class, 'show']);
            Route::post('orders/{order}/confirm', [SellerOrderController::class, 'confirm']);
            Route::post('orders/{order}/reject', [SellerOrderController::class, 'reject']);
            Route::post('orders/{order}/ready', [SellerOrderController::class, 'ready']);
            Route::post('orders/{order}/verify-pickup', [SellerOrderController::class, 'verifyPickup'])
                ->middleware('throttle:pickup-code');
            Route::post('orders/{order}/deliver', [SellerOrderController::class, 'deliver']);

            Route::get('reviews', [SellerReviewController::class, 'index']);
            Route::get('reviews/summary', [SellerReviewController::class, 'summary']);
            Route::post('reviews/{review}/reply', [SellerReviewController::class, 'reply']);
            Route::post('reviews/{review}/report', [SellerReviewController::class, 'report']);
        });

        Route::prefix('admin')->middleware('admin')->group(function () {
            Route::get('shops', [AdminShopController::class, 'index']);
            Route::patch('shops/{shop}', [AdminShopController::class, 'update']);
        });
    });
});
