<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PostQuotaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_a_shop_can_post_five_times_per_day_then_is_blocked(): void
    {
        $shop = Shop::factory()->approved()->create();
        $product = Product::factory()->for($shop)->withVariants()->create();

        for ($i = 1; $i <= 5; $i++) {
            $this->actingAs($shop->owner)
                ->post('/api/v1/seller/posts', $this->payload([$product->id]), ['Accept' => 'application/json'])
                ->assertCreated()
                ->assertJsonPath('meta.quota.remaining_today', 5 - $i);
        }

        $this->actingAs($shop->owner)
            ->post('/api/v1/seller/posts', $this->payload(), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('quota');
    }

    public function test_deleting_a_post_does_not_give_the_slot_back(): void
    {
        $shop = Shop::factory()->approved()->create();
        Post::factory()->count(5)->for($shop)->create();
        $shop->posts()->first()->delete();

        $this->actingAs($shop->owner)
            ->getJson('/api/v1/seller/posts/quota')
            ->assertJsonPath('remaining_today', 0);
    }

    public function test_the_limit_resets_at_manila_midnight(): void
    {
        $this->travelTo(now('Asia/Manila')->setTime(23, 30));

        $shop = Shop::factory()->approved()->create();
        Post::factory()->count(5)->for($shop)->create(['published_at' => now()]);

        $this->actingAs($shop->owner)->getJson('/api/v1/seller/posts/quota')->assertJsonPath('remaining_today', 0);

        $this->travel(31)->minutes();

        $this->actingAs($shop->owner)->getJson('/api/v1/seller/posts/quota')->assertJsonPath('remaining_today', 5);
    }

    public function test_sellers_can_only_tag_their_own_products(): void
    {
        $shop = Shop::factory()->approved()->create();
        $someoneElses = Product::factory()->withVariants()->create();

        $this->actingAs($shop->owner)
            ->post('/api/v1/seller/posts', $this->payload([$someoneElses->id]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('product_ids');
    }

    public function test_pending_shops_cannot_post(): void
    {
        $shop = Shop::factory()->create();

        $this->actingAs($shop->owner)
            ->post('/api/v1/seller/posts', $this->payload(), ['Accept' => 'application/json'])
            ->assertForbidden();
    }

    /**
     * @param  list<int>  $productIds
     */
    private function payload(array $productIds = []): array
    {
        return [
            'caption' => 'Bagong dating!',
            'media' => [UploadedFile::fake()->image('photo.jpg', 800, 800)],
            'product_ids' => $productIds,
        ];
    }
}
