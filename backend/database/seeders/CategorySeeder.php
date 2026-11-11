<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /** Same categories (and order) as the storefront's mock data. */
    public const CATEGORIES = [
        ['name' => 'Electronics', 'slug' => 'electronics', 'image' => '/images/products/product-phone.jpg'],
        ['name' => 'Computers', 'slug' => 'computers', 'image' => '/images/products/product-laptop.jpg'],
        ['name' => 'Audio', 'slug' => 'audio', 'image' => '/images/products/product-headphones.jpg'],
        ['name' => 'Watches', 'slug' => 'watches', 'image' => '/images/products/product-wristwatch.jpg'],
        ['name' => 'Fashion', 'slug' => 'fashion', 'image' => '/images/products/product-shoes.jpg'],
        ['name' => 'Bags & Luggage', 'slug' => 'bags', 'image' => '/images/products/product-bag.jpg'],
        ['name' => 'Cameras', 'slug' => 'cameras', 'image' => '/images/products/product-camera.jpg'],
        ['name' => 'Smart Wearables', 'slug' => 'wearables', 'image' => '/images/products/product-watch.jpg'],
    ];

    public function run(): void
    {
        foreach (self::CATEGORIES as $i => $category) {
            Category::updateOrCreate(
                ['slug' => $category['slug']],
                $category + ['sort_order' => $i, 'is_active' => true],
            );
        }
    }
}
