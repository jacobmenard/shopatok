<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\CheckoutService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private Product $product;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();

        $this->product = Product::factory()->withVariants(['Sand / M' => 5])->create();
        $this->customer = User::factory()->create();
        $this->customer->cartItems()->create(['product_variant_id' => $this->product->variants->first()->id, 'quantity' => 1]);
        $this->order = app(CheckoutService::class)->checkout($this->customer, PaymentMethod::CashOnDelivery)->first();
    }

    public function test_items_can_only_be_reviewed_after_delivery(): void
    {
        $item = $this->order->items->first();

        $this->actingAs($this->customer)
            ->postJson("/api/v1/order-items/{$item->id}/review", ['rating' => 5])
            ->assertUnprocessable();
    }

    public function test_review_updates_product_and_shop_ratings_and_cannot_be_repeated(): void
    {
        $this->deliver();
        $item = $this->order->items->first();

        $this->actingAs($this->customer)
            ->postJson("/api/v1/order-items/{$item->id}/review", [
                'rating' => 4,
                'body' => 'Nice fabric.',
                'tags' => ['Good quality'],
            ])
            ->assertCreated()
            ->assertJsonPath('data.variant_name', 'Sand / M')
            ->assertJsonPath('data.verified_purchase', true);

        $this->assertSame(4.0, $this->product->fresh()->rating_avg);
        $this->assertSame(1, $this->product->shop->fresh()->rating_count);

        $this->actingAs($this->customer)
            ->postJson("/api/v1/order-items/{$item->id}/review", ['rating' => 5])
            ->assertUnprocessable();
    }

    public function test_another_customer_cannot_review_someone_elses_item(): void
    {
        $this->deliver();

        $this->actingAs(User::factory()->create())
            ->postJson("/api/v1/order-items/{$this->order->items->first()->id}/review", ['rating' => 1])
            ->assertNotFound();
    }

    public function test_seller_can_reply_once(): void
    {
        $this->deliver();
        $item = $this->order->items->first();
        $reviewId = $this->actingAs($this->customer)
            ->postJson("/api/v1/order-items/{$item->id}/review", ['rating' => 2])
            ->json('data.id');

        $seller = $this->product->shop->owner;

        $this->actingAs($seller)->getJson('/api/v1/seller/reviews?filter=needs_reply')->assertJsonCount(1, 'data');

        $this->actingAs($seller)
            ->postJson("/api/v1/seller/reviews/{$reviewId}/reply", ['body' => 'Sorry po! Message us for an exchange.'])
            ->assertOk()
            ->assertJsonPath('data.shop_reply', 'Sorry po! Message us for an exchange.');

        $this->actingAs($seller)
            ->postJson("/api/v1/seller/reviews/{$reviewId}/reply", ['body' => 'Again'])
            ->assertUnprocessable();
    }

    public function test_public_reviews_include_a_star_distribution(): void
    {
        $this->deliver();
        $this->actingAs($this->customer)
            ->postJson("/api/v1/order-items/{$this->order->items->first()->id}/review", ['rating' => 5]);

        $shop = $this->product->shop;

        $this->getJson("/api/v1/shops/{$shop->slug}/products/{$this->product->slug}/reviews")
            ->assertOk()
            ->assertJsonPath('summary.count', 1)
            ->assertJsonPath('summary.distribution.5', 1)
            ->assertJsonPath('data.0.rating', 5);
    }

    private function deliver(): void
    {
        foreach ([OrderStatus::Confirmed, OrderStatus::ReadyForPickup, OrderStatus::PickedUp, OrderStatus::Delivered] as $status) {
            $this->order->transitionTo($status);
        }
    }
}
