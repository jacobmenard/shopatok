<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_cart_with_two_shops_becomes_two_orders_with_the_fee_per_unit(): void
    {
        $customer = User::factory()->create();
        $polo = Product::factory()->withVariants(['M' => 5])->create(['base_price_cents' => 45000]);
        $ube = Product::factory()->withVariants(['Jar' => 10])->create(['base_price_cents' => 18000]);

        $this->actingAs($customer)
            ->postJson('/api/v1/cart/items', ['variant_id' => $polo->variants->first()->id, 'quantity' => 3])
            ->assertCreated()
            ->assertJsonPath('summary.subtotal_cents', 3 * 46000);

        $this->actingAs($customer)
            ->postJson('/api/v1/cart/items', ['variant_id' => $ube->variants->first()->id, 'quantity' => 1])
            ->assertCreated();

        $response = $this->actingAs($customer)
            ->postJson('/api/v1/checkout', ['payment_method' => 'cod'])
            ->assertCreated()
            ->assertJsonCount(2, 'data');

        $poloOrder = collect($response->json('data'))->firstWhere('shop.id', $polo->shop_id);
        $this->assertSame(3 * 46000, $poloOrder['total_cents']);
        $this->assertSame('pending', $poloOrder['status']);
        $this->assertMatchesRegularExpression('/^PTK-[A-Z0-9]{6}$/', $poloOrder['transaction_code']);

        $this->assertDatabaseHas('orders', ['shop_id' => $polo->shop_id, 'platform_fee_cents' => 3 * 1000]);
        $this->assertSame(2, $polo->variants->first()->fresh()->stock);
        $this->assertDatabaseCount('cart_items', 0);
    }

    public function test_checkout_fails_when_stock_ran_out_and_nothing_is_ordered(): void
    {
        $customer = User::factory()->create();
        $product = Product::factory()->withVariants(['M' => 2])->create();
        $variant = $product->variants->first();

        $this->actingAs($customer)->postJson('/api/v1/cart/items', ['variant_id' => $variant->id, 'quantity' => 2]);
        $variant->update(['stock' => 1]);

        $this->actingAs($customer)
            ->postJson('/api/v1/checkout', ['payment_method' => 'cod'])
            ->assertUnprocessable();

        $this->assertDatabaseCount('orders', 0);
        $this->assertSame(1, $variant->fresh()->stock);
    }

    public function test_cart_rejects_more_than_the_stock(): void
    {
        $product = Product::factory()->withVariants(['M' => 1])->create();

        $this->actingAs(User::factory()->create())
            ->postJson('/api/v1/cart/items', ['variant_id' => $product->variants->first()->id, 'quantity' => 2])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('quantity');
    }

    public function test_seller_cannot_buy_from_their_own_shop(): void
    {
        $shop = Shop::factory()->approved()->create();
        $product = Product::factory()->for($shop)->withVariants()->create();

        $this->actingAs($shop->owner)
            ->postJson('/api/v1/cart/items', ['variant_id' => $product->variants->first()->id, 'quantity' => 1])
            ->assertUnprocessable();
    }

    public function test_products_from_unapproved_shops_cannot_be_added(): void
    {
        $shop = Shop::factory()->create();
        $product = Product::factory()->for($shop)->withVariants()->create();

        $this->actingAs(User::factory()->create())
            ->postJson('/api/v1/cart/items', ['variant_id' => $product->variants->first()->id, 'quantity' => 1])
            ->assertNotFound();
    }
}
