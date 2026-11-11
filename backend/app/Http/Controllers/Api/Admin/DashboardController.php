<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\ContactMessage;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $counted = Order::query()->where('status', '!=', Order::STATUS_CANCELLED);

        $byStatus = Order::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $statuses = [];
        foreach (Order::STATUSES as $status) {
            $statuses[$status] = (int) ($byStatus[$status] ?? 0);
        }

        $sales = Order::query()
            ->where('status', '!=', Order::STATUS_CANCELLED)
            ->where('created_at', '>=', now()->subDays(29)->startOfDay())
            ->selectRaw('date(created_at) as day, count(*) as orders, sum(total) as revenue')
            ->groupBy('day')
            ->orderBy('day')
            ->get()
            ->map(fn ($row) => [
                'day' => $row->day,
                'orders' => (int) $row->orders,
                'revenue' => round((float) $row->revenue, 2),
            ])
            ->values();

        $lowStock = Product::query()
            ->where('is_active', true)
            ->where('stock', '<=', config('shop.low_stock_threshold'))
            ->orderBy('stock')
            ->limit(10)
            ->get(['id', 'title', 'stock'])
            ->map(fn (Product $p) => ['id' => (string) $p->id, 'title' => $p->title, 'stock' => $p->stock])
            ->values();

        return response()->json([
            'totals' => [
                'orders' => Order::query()->count(),
                'revenue' => round((float) $counted->sum('total'), 2),
                'customers' => User::query()->where('role', User::ROLE_CUSTOMER)->count(),
                'products' => Product::query()->count(),
                'unreadMessages' => ContactMessage::query()->where('status', 'new')->count(),
            ],
            'ordersByStatus' => $statuses,
            'salesLast30Days' => $sales,
            'lowStock' => $lowStock,
            'recentOrders' => OrderResource::collection(
                Order::query()->with('items')->latest()->latest('id')->limit(5)->get()
            )->resolve($request),
        ]);
    }
}
