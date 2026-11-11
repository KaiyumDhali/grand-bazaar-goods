<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        return [
            'category_id' => Category::factory(),
            'sku' => strtoupper(fake()->unique()->bothify('SKU-????-####')),
            'title' => fake()->unique()->words(4, true),
            'brand' => fake()->company(),
            'description' => fake()->sentence(12),
            'features' => [fake()->words(3, true), fake()->words(3, true)],
            'price' => fake()->randomFloat(2, 10, 500),
            'old_price' => null,
            'stock' => 25,
            'rating' => 4.2,
            'reviews_count' => 10,
            'prime' => false,
            'badge' => null,
            'is_active' => true,
        ];
    }

    public function onSale(): static
    {
        return $this->state(fn (array $attributes) => [
            'old_price' => round($attributes['price'] * 1.4, 2),
        ]);
    }

    public function outOfStock(): static
    {
        return $this->state(fn () => ['stock' => 0]);
    }
}
