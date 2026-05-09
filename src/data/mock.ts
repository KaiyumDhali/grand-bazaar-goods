import headphones from "@/assets/product-headphones.jpg";
import watch from "@/assets/product-watch.jpg";
import laptop from "@/assets/product-laptop.jpg";
import phone from "@/assets/product-phone.jpg";
import shoes from "@/assets/product-shoes.jpg";
import bag from "@/assets/product-bag.jpg";
import wristwatch from "@/assets/product-wristwatch.jpg";
import camera from "@/assets/product-camera.jpg";

export type Product = {
  id: string;
  title: string;
  image: string;
  images?: string[];
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: number;
  prime?: boolean;
  badge?: string;
  brand?: string;
  description?: string;
  features?: string[];
  inStock?: boolean;
  category: string;
};

const galleryPool = [headphones, watch, laptop, phone, shoes, bag, wristwatch, camera];

function gallery(main: string): string[] {
  const others = galleryPool.filter((g) => g !== main).slice(0, 3);
  return [main, ...others];
}

export const products: Product[] = [
  { id: "1", category: "audio", title: "Wireless Noise Cancelling Over-Ear Headphones", image: headphones, images: gallery(headphones), price: 89.99, oldPrice: 149.99, rating: 4.5, reviews: 12453, prime: true, badge: "Best Seller", brand: "SoundMax", description: "Experience studio-quality sound with active noise cancellation, 40-hour battery life, and ultra-soft memory foam ear cushions.", features: ["Active Noise Cancellation", "40h battery", "Bluetooth 5.3", "Foldable design", "Built-in mic"] },
  { id: "2", category: "wearables", title: "Smart Watch Series X with Health Tracking", image: watch, images: gallery(watch), price: 199.0, oldPrice: 249.0, rating: 4.3, reviews: 8721, prime: true, brand: "PulseTech", description: "Track heart rate, SpO2, sleep, and 100+ workouts on a vibrant AMOLED display. Water-resistant up to 50m.", features: ["AMOLED display", "Heart rate & SpO2", "GPS built-in", "5 ATM water resistance", "7-day battery"] },
  { id: "3", category: "computers", title: "UltraBook Pro 14\" Laptop, 16GB RAM, 512GB SSD", image: laptop, images: gallery(laptop), price: 1099.0, oldPrice: 1299.0, rating: 4.6, reviews: 3210, prime: true, badge: "Deal of the Day", brand: "Nexon", description: "Powerful 14-inch ultrabook with the latest processor, 16GB RAM and a fast 512GB NVMe SSD — built for creators.", features: ["14\" 2.8K display", "16GB DDR5 RAM", "512GB NVMe SSD", "Backlit keyboard", "Thunderbolt 4"] },
  { id: "4", category: "electronics", title: "Pro Smartphone 256GB - Space Black", image: phone, images: gallery(phone), price: 749.0, rating: 4.7, reviews: 24018, prime: true, brand: "Aero", description: "Flagship smartphone with a triple camera system, all-day battery, and a stunning 6.7-inch display.", features: ["6.7\" OLED 120Hz", "Triple camera system", "256GB storage", "5G capable", "All-day battery"] },
  { id: "5", category: "fashion", title: "Classic Low-Top Sneakers (Pack of 2)", image: shoes, images: gallery(shoes), price: 64.5, oldPrice: 89.0, rating: 4.2, reviews: 1502, brand: "Stride", description: "Timeless low-top sneakers built with breathable canvas and a cushioned insole for all-day comfort.", features: ["Breathable canvas", "Cushioned insole", "Rubber outsole", "Pack of 2"] },
  { id: "6", category: "bags", title: "Everyday Travel Backpack 25L Water Resistant", image: bag, images: gallery(bag), price: 39.99, rating: 4.4, reviews: 5621, prime: true, brand: "Voyager", description: "Sleek 25L backpack with padded laptop sleeve, water-resistant fabric, and smart organization for daily use.", features: ["25L capacity", "Fits 15.6\" laptop", "Water-resistant", "USB charging port"] },
  { id: "7", category: "watches", title: "Luxury Chronograph Leather Wristwatch", image: wristwatch, images: gallery(wristwatch), price: 159.0, oldPrice: 220.0, rating: 4.5, reviews: 982, badge: "Limited", brand: "Heritage", description: "Premium chronograph with genuine leather strap, sapphire-coated crystal, and Japanese quartz movement.", features: ["Chronograph dial", "Genuine leather strap", "Japanese quartz", "30m water resistant"] },
  { id: "8", category: "cameras", title: "DSLR Camera with 18-55mm Lens Kit", image: camera, images: gallery(camera), price: 549.0, oldPrice: 699.0, rating: 4.6, reviews: 3450, prime: true, brand: "OptiCam", description: "Capture stunning photos and 4K video with this 24MP DSLR kit, complete with a versatile 18-55mm lens.", features: ["24MP APS-C sensor", "4K video", "18-55mm lens included", "Wi-Fi & Bluetooth"] },
];

export type Category = { name: string; image: string; href: string };

export const categories: Category[] = [
  { name: "Electronics", image: phone, href: "/category/electronics" },
  { name: "Computers", image: laptop, href: "/category/computers" },
  { name: "Audio", image: headphones, href: "/category/audio" },
  { name: "Watches", image: wristwatch, href: "/category/watches" },
  { name: "Fashion", image: shoes, href: "/category/fashion" },
  { name: "Bags & Luggage", image: bag, href: "/category/bags" },
  { name: "Cameras", image: camera, href: "/category/cameras" },
  { name: "Smart Wearables", image: watch, href: "/category/wearables" },
];

export const navCategories = [
  "All", "Today's Deals", "Electronics", "Computers", "Fashion", "Home & Kitchen", "Beauty", "Books", "Toys", "Sports", "Automotive", "Grocery",
];
