<?php

namespace Database\Factories;

use App\Enums\ShopStatus;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Shop>
 */
class ShopFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->company();

        return [
            'owner_id' => User::factory()->seller(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'description' => fake()->sentence(),
            'street' => fake()->buildingNumber().' '.fake()->streetName(),
            'barangay' => fake()->word(),
            'city' => 'Quezon City',
            'province' => 'Metro Manila',
            'zip' => '1100',
            'contact_mobile' => '09'.fake()->numerify('#########'),
            'status' => ShopStatus::Pending,
        ];
    }

    public function approved(): static
    {
        return $this->state(fn () => ['status' => ShopStatus::Approved, 'approved_at' => now()]);
    }
}
