<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    private const IMG = '/images/products/';

    public function run(): void
    {
        $categories = Category::pluck('id', 'slug');

        // Mirrors src/data/mock.ts of the storefront. Each product gets its own picture first,
        // followed by three other pictures, exactly like the frontend's gallery() helper.
        $pool = ['headphones', 'watch', 'laptop', 'phone', 'shoes', 'bag', 'wristwatch', 'camera'];

        $products = [
            ['sku' => 'SM-HP-001', 'img' => 'headphones', 'category' => 'audio', 'title' => 'Wireless Noise Cancelling Over-Ear Headphones', 'price' => 89.99, 'old_price' => 149.99, 'rating' => 4.5, 'reviews_count' => 12453, 'prime' => true, 'badge' => 'Best Seller', 'brand' => 'SoundMax', 'stock' => 120, 'description' => 'Experience studio-quality sound with active noise cancellation, 40-hour battery life, and ultra-soft memory foam ear cushions.', 'features' => ['Active Noise Cancellation', '40h battery', 'Bluetooth 5.3', 'Foldable design', 'Built-in mic']],
            ['sku' => 'PT-SW-002', 'img' => 'watch', 'category' => 'wearables', 'title' => 'Smart Watch Series X with Health Tracking', 'price' => 199.00, 'old_price' => 249.00, 'rating' => 4.3, 'reviews_count' => 8721, 'prime' => true, 'badge' => null, 'brand' => 'PulseTech', 'stock' => 80, 'description' => 'Track heart rate, SpO2, sleep, and 100+ workouts on a vibrant AMOLED display. Water-resistant up to 50m.', 'features' => ['AMOLED display', 'Heart rate & SpO2', 'GPS built-in', '5 ATM water resistance', '7-day battery']],
            ['sku' => 'NX-UB-003', 'img' => 'laptop', 'category' => 'computers', 'title' => 'UltraBook Pro 14" Laptop, 16GB RAM, 512GB SSD', 'price' => 1099.00, 'old_price' => 1299.00, 'rating' => 4.6, 'reviews_count' => 3210, 'prime' => true, 'badge' => 'Deal of the Day', 'brand' => 'Nexon', 'stock' => 35, 'description' => 'Powerful 14-inch ultrabook with the latest processor, 16GB RAM and a fast 512GB NVMe SSD — built for creators.', 'features' => ['14" 2.8K display', '16GB DDR5 RAM', '512GB NVMe SSD', 'Backlit keyboard', 'Thunderbolt 4']],
            ['sku' => 'AE-PS-004', 'img' => 'phone', 'category' => 'electronics', 'title' => 'Pro Smartphone 256GB - Space Black', 'price' => 749.00, 'old_price' => null, 'rating' => 4.7, 'reviews_count' => 24018, 'prime' => true, 'badge' => null, 'brand' => 'Aero', 'stock' => 200, 'description' => 'Flagship smartphone with a triple camera system, all-day battery, and a stunning 6.7-inch display.', 'features' => ['6.7" OLED 120Hz', 'Triple camera system', '256GB storage', '5G capable', 'All-day battery']],
            ['sku' => 'ST-SN-005', 'img' => 'shoes', 'category' => 'fashion', 'title' => 'Classic Low-Top Sneakers (Pack of 2)', 'price' => 64.50, 'old_price' => 89.00, 'rating' => 4.2, 'reviews_count' => 1502, 'prime' => false, 'badge' => null, 'brand' => 'Stride', 'stock' => 150, 'description' => 'Timeless low-top sneakers built with breathable canvas and a cushioned insole for all-day comfort.', 'features' => ['Breathable canvas', 'Cushioned insole', 'Rubber outsole', 'Pack of 2']],
            ['sku' => 'VG-BP-006', 'img' => 'bag', 'category' => 'bags', 'title' => 'Everyday Travel Backpack 25L Water Resistant', 'price' => 39.99, 'old_price' => null, 'rating' => 4.4, 'reviews_count' => 5621, 'prime' => true, 'badge' => null, 'brand' => 'Voyager', 'stock' => 300, 'description' => 'Sleek 25L backpack with padded laptop sleeve, water-resistant fabric, and smart organization for daily use.', 'features' => ['25L capacity', 'Fits 15.6" laptop', 'Water-resistant', 'USB charging port']],
            ['sku' => 'HR-WW-007', 'img' => 'wristwatch', 'category' => 'watches', 'title' => 'Luxury Chronograph Leather Wristwatch', 'price' => 159.00, 'old_price' => 220.00, 'rating' => 4.5, 'reviews_count' => 982, 'prime' => false, 'badge' => 'Limited', 'brand' => 'Heritage', 'stock' => 40, 'description' => 'Premium chronograph with genuine leather strap, sapphire-coated crystal, and Japanese quartz movement.', 'features' => ['Chronograph dial', 'Genuine leather strap', 'Japanese quartz', '30m water resistant']],
            ['sku' => 'OC-DS-008', 'img' => 'camera', 'category' => 'cameras', 'title' => 'DSLR Camera with 18-55mm Lens Kit', 'price' => 549.00, 'old_price' => 699.00, 'rating' => 4.6, 'reviews_count' => 3450, 'prime' => true, 'badge' => null, 'brand' => 'OptiCam', 'stock' => 25, 'description' => 'Capture stunning photos and 4K video with this 24MP DSLR kit, complete with a versatile 18-55mm lens.', 'features' => ['24MP APS-C sensor', '4K video', '18-55mm lens included', 'Wi-Fi & Bluetooth']],
        ];

        foreach ($products as $row) {
            $main = $row['img'];
            $categorySlug = $row['category'];
            unset($row['img'], $row['category']);

            $product = Product::updateOrCreate(
                ['sku' => $row['sku']],
                $row + ['category_id' => $categories[$categorySlug], 'is_active' => true],
            );

            // Rebuild the gallery so re-running the seeder never duplicates images.
            $product->images()->delete();
            $others = array_slice(array_values(array_diff($pool, [$main])), 0, 3);
            foreach (array_merge([$main], $others) as $i => $name) {
                $product->images()->create([
                    'url' => self::IMG.'product-'.$name.'.jpg',
                    'sort_order' => $i,
                ]);
            }
        }
    }
}
