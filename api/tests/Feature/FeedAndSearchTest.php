<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Post;
use App\Models\Shop;
use App\Models\User;
use App\Services\FeedRanking;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FeedAndSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_feed_ranks_by_visits_and_hides_unapproved_shops(): void
    {
        $quiet = Post::factory()->create(['published_at' => now()->subHours(3)]);
        $popular = Post::factory()->create(['published_at' => now()->subHours(3)]);
        $hidden = Post::factory()->for(Shop::factory())->create();

        $ranking = app(FeedRanking::class);
        foreach (range(1, 20) as $viewer) {
            $ranking->recordView($popular, "u:{$viewer}");
        }
        $ranking->refresh();

        $ids = collect($this->getJson('/api/v1/feed')->assertOk()->json('data'))->pluck('id');

        $this->assertSame([$popular->id, $quiet->id], $ids->all());
        $this->assertNotContains($hidden->id, $ids);
    }

    public function test_a_viewer_is_counted_once_per_day(): void
    {
        $post = Post::factory()->create();
        $user = User::factory()->create();

        $this->actingAs($user)->postJson("/api/v1/posts/{$post->id}/view")->assertJsonPath('counted', true);
        $this->actingAs($user)->postJson("/api/v1/posts/{$post->id}/view")->assertJsonPath('counted', false);

        $this->assertSame(1, $post->fresh()->view_count);
    }

    public function test_feed_shows_whether_the_viewer_liked_a_post(): void
    {
        $post = Post::factory()->create();
        $user = User::factory()->create();

        $this->actingAs($user)->postJson("/api/v1/posts/{$post->id}/like")->assertJsonPath('likes_count', 1);
        $this->actingAs($user)->postJson("/api/v1/posts/{$post->id}/like")->assertJsonPath('likes_count', 1);

        $token = $user->createToken('test')->plainTextToken;
        $this->app['auth']->forgetGuards();

        $this->withToken($token)->getJson('/api/v1/feed')->assertJsonPath('data.0.liked_by_me', true);
    }

    public function test_shop_search_filters_by_name_and_category_and_sorts(): void
    {
        $food = Category::factory()->create(['name' => 'Food', 'slug' => 'food']);
        Shop::factory()->approved()->create(['name' => 'Bahay Threads', 'rating_avg' => 4.7, 'followers_count' => 2340]);
        Shop::factory()->approved()->create(['name' => 'Kusina ni Lola', 'category_id' => $food->id, 'rating_avg' => 4.9, 'followers_count' => 5120]);
        Shop::factory()->create(['name' => 'Pending Threads']);

        $this->getJson('/api/v1/shops?q=threads')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Bahay Threads');

        $this->getJson('/api/v1/shops?category=food')->assertJsonCount(1, 'data');

        $this->getJson('/api/v1/shops?sort=top_rated')->assertJsonPath('data.0.name', 'Kusina ni Lola');
    }

    public function test_following_a_shop_updates_the_count(): void
    {
        $shop = Shop::factory()->approved()->create();
        $user = User::factory()->create();

        $this->actingAs($user)->postJson("/api/v1/shops/{$shop->slug}/follow")->assertJsonPath('followers_count', 1);
        $this->actingAs($user)->deleteJson("/api/v1/shops/{$shop->slug}/follow")->assertJsonPath('followers_count', 0);
    }
}
