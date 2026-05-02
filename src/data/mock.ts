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
};

export const products: Product[] = [
  { id: "1", title: "Wireless Noise Cancelling Over-Ear Headphones", image: headphones, price: 89.99, oldPrice: 149.99, rating: 4.5, reviews: 12453, prime: true, badge: "Best Seller" },
  { id: "2", title: "Smart Watch Series X with Health Tracking", image: watch, price: 199.0, oldPrice: 249.0, rating: 4.3, reviews: 8721, prime: true },
  { id: "3", title: "UltraBook Pro 14\" Laptop, 16GB RAM, 512GB SSD", image: laptop, price: 1099.0, oldPrice: 1299.0, rating: 4.6, reviews: 3210, prime: true, badge: "Deal of the Day" },
  { id: "4", title: "Pro Smartphone 256GB - Space Black", image: phone, price: 749.0, rating: 4.7, reviews: 24018, prime: true },
  { id: "5", title: "Classic Low-Top Sneakers (Pack of 2)", image: shoes, price: 64.5, oldPrice: 89.0, rating: 4.2, reviews: 1502 },
  { id: "6", title: "Everyday Travel Backpack 25L Water Resistant", image: bag, price: 39.99, rating: 4.4, reviews: 5621, prime: true },
  { id: "7", title: "Luxury Chronograph Leather Wristwatch", image: wristwatch, price: 159.0, oldPrice: 220.0, rating: 4.5, reviews: 982, badge: "Limited" },
  { id: "8", title: "DSLR Camera with 18-55mm Lens Kit", image: camera, price: 549.0, oldPrice: 699.0, rating: 4.6, reviews: 3450, prime: true },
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
