<?php

namespace Database\Factories;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shop;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        $name = Str::title(fake()->unique()->words(3, true));

        return [
            'shop_id' => Shop::factory()->approved(),
            'name' => $name,
            'slug' => Str::slug($name),
            'description' => fake()->paragraph(),
            'base_price_cents' => fake()->numberBetween(100, 2000) * 100,
            'status' => ProductStatus::Published,
        ];
    }

    public function unpublished(): static
    {
        return $this->state(fn () => ['status' => ProductStatus::Unpublished]);
    }

    /**
     * Give the product variants, e.g. withVariants(['S' => 4, 'M' => 12]).
     *
     * @param  array<string, int>  $stockByName
     */
    public function withVariants(array $stockByName = ['One size' => 10]): static
    {
        return $this->afterCreating(function (Product $product) use ($stockByName) {
            $order = 0;

            foreach ($stockByName as $name => $stock) {
                ProductVariant::factory()->for($product)->create([
                    'name' => $name,
                    'stock' => $stock,
                    'sort_order' => $order++,
                ]);
            }
        });
    }
}
