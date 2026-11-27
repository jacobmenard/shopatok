<?php

namespace Database\Seeders;

use App\Enums\ShopStatus;
use App\Models\Category;
use App\Models\Product;
use App\Models\Shop;
use App\Models\User;
use App\Services\FeedRanking;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Demo data matching the Shopatok designs. Every demo account's password is "password".
 */
class DatabaseSeeder extends Seeder
{
    public function run(FeedRanking $ranking): void
    {
        $categories = collect(['Clothing', 'Food', 'Gadgets', 'Home', 'Beauty'])
            ->mapWithKeys(fn ($name, $i) => [$name => Category::create([
                'name' => $name,
                'slug' => Str::slug($name),
                'sort_order' => $i,
            ])]);

        User::factory()->admin()->create(['name' => 'Shopatok Admin', 'email' => 'admin@shopatok.test', 'mobile' => null]);
        User::factory()->create(['name' => 'Juan dela Cruz', 'email' => 'juan@shopatok.test', 'mobile' => '09171234567']);

        $bahay = $this->shop('Maricel Bautista', 'maricel@shopatok.test', [
            'name' => 'Bahay Threads',
            'slug' => 'bahay-threads',
            'description' => 'Locally made linen and cotton basics. Orders packed within 24 hours.',
            'category_id' => $categories['Clothing']->id,
            'street' => '45 Kalayaan Ave.',
            'barangay' => 'Pinyahan',
            'city' => 'Quezon City',
            'province' => 'Metro Manila',
            'zip' => '1100',
            'landmark' => 'Orange gate beside the 7-Eleven',
            'pickup_hours' => 'Mon–Sat, 9:00 AM – 7:00 PM',
            'contact_mobile' => '09175550142',
        ]);

        $sizes = fn (array $colors) => collect($colors)
            ->flatMap(fn ($stock, $color) => collect(['S', 'M', 'L', 'XL'])
                ->mapWithKeys(fn ($size, $i) => ["{$color} / {$size}" => $stock[$i]]))
            ->all();

        $polo = $this->product($bahay, 'Linen Polo Shirt', 45000, $categories['Clothing'], $sizes([
            'Sand' => [4, 12, 7, 0], 'White' => [3, 5, 2, 1], 'Olive' => [2, 4, 3, 0], 'Navy' => [1, 2, 2, 0],
        ]), 'Breathable 100% linen, relaxed fit. Machine wash cold.');
        $shorts = $this->product($bahay, 'Linen Drawstring Shorts', 49000, $categories['Clothing'], $sizes([
            'Sand' => [3, 5, 4, 0], 'Olive' => [1, 2, 0, 0],
        ]));
        $tee = $this->product($bahay, 'Cotton Crew Tee', 25000, $categories['Clothing'], $sizes([
            'Black' => [6, 10, 8, 4], 'White' => [3, 4, 3, 2],
        ]));
        $this->product($bahay, 'Canvas Tote Bag', 30000, $categories['Clothing'], ['Natural' => 0]);

        $kusina = $this->shop('Lola Remedios', 'lola@shopatok.test', [
            'name' => 'Kusina ni Lola',
            'slug' => 'kusina-ni-lola',
            'description' => 'Homemade Filipino kakanin and sweets, made fresh every morning.',
            'category_id' => $categories['Food']->id,
            'street' => '12 J.P. Rizal St.',
            'barangay' => 'Sta. Elena',
            'city' => 'Marikina',
            'province' => 'Metro Manila',
            'contact_mobile' => '09185550199',
        ]);
        $ube = $this->product($kusina, 'Ube Halaya 350g', 18000, $categories['Food'], ['350g jar' => 20]);

        $this->post($bahay, 'Bagong dating! Linen polo in 4 colors.', [$polo], hoursAgo: 2);
        $this->post($bahay, 'Weekend restock: drawstring shorts in Olive and Sand are back.', [$shorts], hoursAgo: 26);
        $this->post($bahay, 'Everyday cotton tees, now in Black and White.', [$tee], hoursAgo: 50);
        $this->post($kusina, 'Ube halaya jars, made fresh every morning. Order today, ready tomorrow.', [$ube], hoursAgo: 5);

        $ranking->refresh();
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function shop(string $ownerName, string $email, array $attributes): Shop
    {
        $owner = User::factory()->seller()->create(['name' => $ownerName, 'email' => $email]);

        $shop = new Shop($attributes);
        $shop->slug = $attributes['slug'];
        $shop->owner()->associate($owner);
        $shop->status = ShopStatus::Approved;
        $shop->approved_at = now();
        $shop->save();

        return $shop;
    }

    /**
     * @param  array<string, int>  $variants  name => stock
     */
    private function product(Shop $shop, string $name, int $priceCents, Category $category, array $variants, ?string $description = null): Product
    {
        $product = $shop->products()->create([
            'name' => $name,
            'slug' => Str::slug($name),
            'description' => $description,
            'base_price_cents' => $priceCents,
            'category_id' => $category->id,
        ]);

        $i = 0;
        foreach ($variants as $variantName => $stock) {
            $product->variants()->create(['name' => $variantName, 'stock' => $stock, 'sort_order' => $i++]);
        }

        return $product;
    }

    /**
     * @param  list<Product>  $products
     */
    private function post(Shop $shop, string $caption, array $products, int $hoursAgo): void
    {
        $post = $shop->posts()->create(['caption' => $caption, 'published_at' => now()->subHours($hoursAgo)]);
        $post->products()->sync(collect($products)->pluck('id'));
    }
}
