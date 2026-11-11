<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CategoryController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return CategoryResource::collection(
            Category::query()->withCount('products')->orderBy('sort_order')->orderBy('name')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $category = Category::create($data);

        return (new CategoryResource($category))->response()->setStatusCode(201);
    }

    public function show(Category $category): CategoryResource
    {
        return new CategoryResource($category->loadCount('products'));
    }

    public function update(Request $request, Category $category): CategoryResource
    {
        $category->update($this->validated($request, $category));

        return new CategoryResource($category->refresh()->loadCount('products'));
    }

    public function destroy(Category $category): JsonResponse
    {
        if ($category->products()->exists()) {
            throw ValidationException::withMessages([
                'category' => ['Move or delete the products in this category first.'],
            ]);
        }

        $category->delete();

        return response()->json(['message' => 'Category deleted.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Category $category = null): array
    {
        $r = $category ? 'sometimes' : 'required';

        $data = $request->validate([
            'name' => [$r, 'string', 'max:100'],
            'slug' => ['nullable', 'string', 'max:100', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('categories', 'slug')->ignore($category?->id)],
            'image' => ['nullable', 'string', 'max:500', 'regex:#^(https?://|/)#i'],
            'sortOrder' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'isActive' => ['sometimes', 'boolean'],
        ]);

        $out = [];
        foreach ($data as $key => $value) {
            $out[['sortOrder' => 'sort_order', 'isActive' => 'is_active'][$key] ?? $key] = $value;
        }

        // Derive the slug from the name when none is given on creation.
        if (! $category && empty($out['slug'])) {
            $out['slug'] = $this->uniqueSlug($out['name']);
        }

        // A blank slug on update means "keep the current one" (the column cannot be null).
        if ($category && array_key_exists('slug', $out) && empty($out['slug'])) {
            unset($out['slug']);
        }

        return $out;
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'category';
        $slug = $base;
        $i = 2;

        while (Category::query()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
