<?php

namespace Tests\Feature;

use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SellerTourTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_new_seller_has_not_completed_the_tour(): void
    {
        $shop = Shop::factory()->create();

        $this->actingAs($shop->owner)
            ->getJson('/api/v1/me')
            ->assertOk()
            ->assertJsonPath('data.seller_tour_completed_at', null);
    }

    public function test_a_seller_can_complete_the_tour(): void
    {
        $shop = Shop::factory()->create();

        $this->actingAs($shop->owner)
            ->postJson('/api/v1/seller/tour/complete')
            ->assertOk()
            ->assertJsonPath('data.shop.id', $shop->id);

        $this->assertNotNull($shop->owner->fresh()->seller_tour_completed_at);
    }

    public function test_completing_again_keeps_the_first_timestamp(): void
    {
        $shop = Shop::factory()->create();
        $this->travelTo(now()->subDay());
        $this->actingAs($shop->owner)->postJson('/api/v1/seller/tour/complete')->assertOk();
        $first = $shop->owner->fresh()->seller_tour_completed_at;
        $this->travelBack();

        $this->actingAs($shop->owner)
            ->postJson('/api/v1/seller/tour/complete')
            ->assertOk()
            ->assertJsonPath('data.seller_tour_completed_at', $first->toIso8601String());
    }

    public function test_a_user_without_a_shop_cannot_complete_the_tour(): void
    {
        $this->actingAs(User::factory()->create())
            ->postJson('/api/v1/seller/tour/complete')
            ->assertForbidden();
    }

    public function test_guests_cannot_complete_the_tour(): void
    {
        $this->postJson('/api/v1/seller/tour/complete')->assertUnauthorized();
    }
}
