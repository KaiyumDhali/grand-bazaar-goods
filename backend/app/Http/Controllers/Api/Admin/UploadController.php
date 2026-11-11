<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UploadController extends Controller
{
    /**
     * Upload a product/category picture. Returns a `path` to store on the product's `images`
     * (or the category's `image`) and the absolute `url` for previews.
     * Requires `php artisan storage:link` once on the server.
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            // `image` + explicit mimes: raster formats only, so SVG (script-capable) is rejected.
            'image' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        $stored = $request->file('image')->store('uploads', 'public');
        $path = '/storage/'.$stored;

        return response()->json([
            'path' => $path,
            'url' => url($path),
        ], 201);
    }
}
