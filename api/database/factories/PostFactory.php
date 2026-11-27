<?php

namespace Database\Factories;

use App\Models\Post;
use App\Models\Shop;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Post>
 */
class PostFactory extends Factory
{
    public function definition(): array
    {
        return [
            'shop_id' => Shop::factory()->approved(),
            'caption' => fake()->sentence(12),
            'published_at' => now(),
        ];
    }
}
