<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Moderation list. Deleting goes through DELETE /reviews/{review} (admins may delete any review).
 */
class ReviewController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $v = $request->validate([
            'productId' => ['nullable', 'integer', 'min:1'],
            'rating' => ['nullable', 'integer', 'between:1,5'],
            'perPage' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Review::query()->latest()->latest('id');

        if (! empty($v['productId'])) {
            $query->where('product_id', $v['productId']);
        }
        if (! empty($v['rating'])) {
            $query->where('rating', $v['rating']);
        }

        return ReviewResource::collection($query->paginate($v['perPage'] ?? 20)->withQueryString());
    }
}
