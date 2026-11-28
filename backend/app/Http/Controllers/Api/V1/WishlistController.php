<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Wishlist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $products = Product::with('variants')
            ->whereIn('id', $customer->wishlists()->pluck('product_id'))
            ->where('status', 'published')
            ->get();

        return response()->json([
            'data' => $products->map(fn (Product $p) => $p->toApiArray())->values(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $validated = $request->validate([
            'productId' => ['required', 'integer', 'exists:products,id'],
        ]);

        Wishlist::firstOrCreate([
            'customer_id' => $customer->id,
            'product_id' => (int) $validated['productId'],
        ]);

        return response()->json(['message' => 'Added to wishlist'], 201);
    }

    public function destroy(Request $request, int $productId): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        Wishlist::where('customer_id', $customer->id)
            ->where('product_id', $productId)
            ->delete();

        return response()->json(['message' => 'Removed from wishlist']);
    }
}
