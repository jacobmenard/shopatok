<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\Shop;
use App\Models\User;
use App\Services\CheckoutService;
use App\Enums\PaymentMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderFlowTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private Shop $shop;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();

        $this->shop = Shop::factory()->approved()->create();
        $product = Product::factory()->for($this->shop)->withVariants(['M' => 5])->create();
        $this->customer = User::factory()->create();
        $this->customer->cartItems()->create(['product_variant_id' => $product->variants->first()->id, 'quantity' => 1]);

        $this->order = app(CheckoutService::class)->checkout($this->customer, PaymentMethod::CashOnDelivery)->first();
    }

    public function test_only_the_customer_sees_the_transaction_code(): void
    {
        $this->actingAs($this->customer)
            ->getJson("/api/v1/orders/{$this->order->id}")
            ->assertOk()
            ->assertJsonPath('data.transaction_code', $this->order->transaction_code);

        $this->actingAs($this->shop->owner)
            ->getJson("/api/v1/seller/orders/{$this->order->id}")
            ->assertOk()
            ->assertJsonMissingPath('data.transaction_code')
            ->assertJsonPath('data.earnings_cents', $this->order->total_cents - 1000);
    }

    public function test_full_rider_pickup_flow(): void
    {
        $seller = $this->shop->owner;
        $base = "/api/v1/seller/orders/{$this->order->id}";

        $this->actingAs($seller)->postJson("{$base}/confirm")->assertOk()->assertJsonPath('data.status', 'confirmed');
        $this->actingAs($seller)->postJson("{$base}/ready")->assertOk()->assertJsonPath('data.status', 'ready_for_pickup');

        $this->actingAs($seller)->postJson("{$base}/verify-pickup", ['code' => 'PTK-WRONG1'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('code');

        // Sellers may type the code in lowercase and without the dash.
        $typed = strtolower(str_replace('-', '', $this->order->transaction_code));
        $this->actingAs($seller)->postJson("{$base}/verify-pickup", ['code' => $typed])
            ->assertOk()
            ->assertJsonPath('data.status', 'picked_up');

        $this->actingAs($seller)->postJson("{$base}/deliver")
            ->assertOk()
            ->assertJsonPath('data.status', 'delivered')
            ->assertJsonPath('data.payment_status', 'paid');
    }

    public function test_steps_cannot_be_skipped(): void
    {
        $this->actingAs($this->shop->owner)
            ->postJson("/api/v1/seller/orders/{$this->order->id}/deliver")
            ->assertStatus(409);
    }

    public function test_another_seller_cannot_touch_the_order(): void
    {
        $other = Shop::factory()->approved()->create();

        $this->actingAs($other->owner)
            ->postJson("/api/v1/seller/orders/{$this->order->id}/confirm")
            ->assertNotFound();
    }

    public function test_rejecting_an_order_returns_stock(): void
    {
        $variant = $this->order->items->first()->variant;
        $this->assertSame(4, $variant->fresh()->stock);

        $this->actingAs($this->shop->owner)
            ->postJson("/api/v1/seller/orders/{$this->order->id}/reject", ['reason' => 'Out of fabric'])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(5, $variant->fresh()->stock);
    }

    public function test_customer_can_cancel_only_while_pending(): void
    {
        $this->actingAs($this->shop->owner)->postJson("/api/v1/seller/orders/{$this->order->id}/confirm");

        $this->actingAs($this->customer)
            ->postJson("/api/v1/orders/{$this->order->id}/cancel")
            ->assertUnprocessable();
    }
}
