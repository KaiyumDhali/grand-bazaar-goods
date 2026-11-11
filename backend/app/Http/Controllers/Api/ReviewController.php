<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Review;
use App\Services\ProductRatingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ReviewController extends Controller
{
    public function __construct(private readonly ProductRatingService $ratings) {}

    public function index(int $product): AnonymousResourceCollection
    {
        $model = Product::query()->active()->findOrFail($product);

        $reviews = $model->reviews()->latest()->latest('id')->paginate(10);

        $counts = $model->reviews()
            ->selectRaw('rating, count(*) as total')
            ->groupBy('rating')
            ->pluck('total', 'rating');

        $distribution = [];
        foreach ([5, 4, 3, 2, 1] as $star) {
            $distribution[$star] = (int) ($counts[$star] ?? 0);
        }

        $count = array_sum($distribution);
        $sum = 0;
        foreach ($distribution as $star => $n) {
            $sum += $star * $n;
        }

        return ReviewResource::collection($reviews)->additional([
            'summary' => [
                'average' => $count ? round($sum / $count, 1) : 0,
                'count' => $count,
                'distribution' => $distribution,
            ],
        ]);
    }

    /** Signed-in customers post under their account; guests must supply a display name. */
    public function store(Request $request, int $product): JsonResponse
    {
        $model = Product::query()->active()->findOrFail($product);
        $user = $request->user('sanctum');

        $data = $request->validate([
            'author' => [Rule::requiredIf(! $user), 'nullable', 'string', 'max:60'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'title' => ['required', 'string', 'max:100'],
            'body' => ['required', 'string', 'min:10', 'max:1000'],
        ]);

        if ($user && Review::query()->where('product_id', $model->id)->where('user_id', $user->id)->exists()) {
            throw ValidationException::withMessages([
                'rating' => ['You have already reviewed this product.'],
            ]);
        }

        $verified = $user
            ? OrderItem::query()
                ->where('product_id', $model->id)
                ->whereHas('order', fn ($q) => $q->where('user_id', $user->id)->where('status', '!=', 'Cancelled'))
                ->exists()
            : false;

        $review = DB::transaction(function () use ($model, $user, $data, $verified) {
            $review = Review::create([
                'product_id' => $model->id,
                'user_id' => $user?->id,
                'author' => trim($data['author'] ?? '') ?: $user->name,
                'rating' => $data['rating'],
                'title' => trim($data['title']),
                'body' => trim($data['body']),
                'verified_purchase' => $verified,
            ]);

            $this->ratings->add($model, $review->rating);

            return $review;
        });

        return (new ReviewResource($review))->response()->setStatusCode(201);
    }

    public function destroy(Request $request, Review $review): JsonResponse
    {
        $user = $request->user();

        if (! $user->isAdmin() && $review->user_id !== $user->id) {
            abort(403, 'You can only delete your own reviews.');
        }

        DB::transaction(function () use ($review) {
            $product = Product::query()->find($review->product_id);
            $rating = $review->rating;

            $review->delete();

            if ($product) {
                $this->ratings->remove($product, $rating);
            }
        });

        return response()->json(['message' => 'Review deleted.']);
    }
}
