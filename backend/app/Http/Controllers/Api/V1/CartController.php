<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\CartCalculator;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class CartController extends Controller
{
    private function customer(): ?Customer
    {
        $user = Auth::guard('web')->user();
        return $user instanceof Customer ? $user : null;
    }

    public function show(Request $request): JsonResponse
    {
        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function addItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'productId' => ['required'],
            'variantId' => ['nullable'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $product = Product::select('id', 'status', 'stock', 'price_paise', 'mrp_paise')
            ->where('id', (int) $validated['productId'])
            ->where('status', 'published')
            ->firstOrFail();

        $variant = null;
        $variantId = null;
        if (! empty($validated['variantId'])) {
            $variant = ProductVariant::select('id', 'product_id', 'stock', 'price_paise', 'mrp_paise')
                ->where('id', (int) $validated['variantId'])
                ->where('product_id', $product->id)
                ->firstOrFail();
            $variantId = $variant->id;
        }

        $availableStock = $variant ? $variant->stock : $product->stock;
        if ($availableStock <= 0) {
            return response()->json(['message' => 'This item is currently out of stock.'], 422);
        }

        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), true);
        $qty = (int) ($validated['quantity'] ?? 1);
        $variantKey = $variantId ?? 0;

        $errorMsg = null;

        DB::transaction(function () use ($cart, $product, $variantId, $variantKey, $qty, $availableStock, &$errorMsg): void {
            $existing = CartItem::where('cart_id', $cart->id)
                ->where('product_id', $product->id)
                ->where('variant_key', $variantKey)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                $targetQty = $existing->quantity + $qty;
                if ($targetQty > $availableStock) {
                    $errorMsg = "Only {$availableStock} unit(s) available in stock.";
                    return;
                }
                $existing->update(['quantity' => min(50, $targetQty)]);
            } else {
                if ($qty > $availableStock) {
                    $errorMsg = "Only {$availableStock} unit(s) available in stock.";
                    return;
                }
                try {
                    CartItem::create([
                        'cart_id' => $cart->id,
                        'product_id' => $product->id,
                        'variant_id' => $variantId,
                        'variant_key' => $variantKey,
                        'quantity' => min(50, $qty),
                    ]);
                } catch (QueryException $e) {
                    // Concurrent race fallback: increment row cleanly
                    $raceRow = CartItem::where('cart_id', $cart->id)
                        ->where('product_id', $product->id)
                        ->where('variant_key', $variantKey)
                        ->lockForUpdate()
                        ->first();
                    if ($raceRow) {
                        $raceRow->update(['quantity' => min(50, $availableStock, $raceRow->quantity + $qty)]);
                    }
                }
            }
        });

        if ($errorMsg !== null) {
            return response()->json(['message' => $errorMsg], 422);
        }

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function updateQuantity(Request $request, int $itemId): JsonResponse
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:0', 'max:50'],
        ]);

        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);
        if (! $cart) {
            return response()->json(['message' => 'Cart not found.'], 404);
        }

        $item = CartItem::with(['product:id,stock', 'variant:id,stock'])
            ->where('id', $itemId)
            ->where('cart_id', $cart->id)
            ->first();

        if (! $item) {
            return response()->json(['message' => 'Cart item not found.'], 404);
        }

        if ($validated['quantity'] <= 0) {
            $item->delete();
        } else {
            $availableStock = $item->variant ? $item->variant->stock : ($item->product?->stock ?? 50);
            if ($validated['quantity'] > $availableStock) {
                return response()->json(['message' => "Only {$availableStock} unit(s) available in stock."], 422);
            }
            $item->update(['quantity' => $validated['quantity']]);
        }

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function removeItem(Request $request, int $itemId): JsonResponse
    {
        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);
        if ($cart) {
            CartItem::where('id', $itemId)->where('cart_id', $cart->id)->delete();
        }

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function applyCoupon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:60'],
        ]);

        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);
        $snapshot = CartCalculator::toCartResponse($cart);
        $check = CartCalculator::validateCoupon($validated['code'], $snapshot['subtotalPaise'], $snapshot['items']);

        if (! $check['valid']) {
            return response()->json(['message' => $check['message']], 422);
        }

        if ($cart) {
            $cart->update(['coupon_code' => strtoupper(trim($validated['code']))]);
        }

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function removeCoupon(Request $request): JsonResponse
    {
        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);
        if ($cart) {
            $cart->update(['coupon_code' => null]);
        }

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function clear(Request $request): JsonResponse
    {
        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);
        if ($cart) {
            $cart->items()->delete();
            $cart->update(['coupon_code' => null]);
        }

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function revalidate(Request $request): JsonResponse
    {
        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);

        return response()->json(['data' => CartCalculator::toCartResponse($cart)]);
    }

    public function validateCoupon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string'],
            'subtotalPaise' => ['sometimes', 'integer', 'min:0'],
            'subtotal_paise' => ['sometimes', 'integer', 'min:0'],
        ]);

        $subtotal = (int) ($validated['subtotalPaise'] ?? $validated['subtotal_paise'] ?? 0);
        $res = CartCalculator::validateCoupon($validated['code'], $subtotal, $request->input('items', []));

        return response()->json(['data' => $res]);
    }

    public function validateCheckout(Request $request): JsonResponse
    {
        $cart = CartCalculator::resolveCart($this->customer(), $request->session()->getId(), false);
        $snapshot = CartCalculator::toCartResponse($cart);
        $errors = [];

        if (empty($snapshot['items'])) {
            $errors[] = 'Your bag is empty.';
        }

        if ($coupon = $request->input('couponCode')) {
            $c = CartCalculator::validateCoupon($coupon, $snapshot['subtotalPaise'], $snapshot['items']);
            if (! $c['valid']) {
                $errors[] = $c['message'];
            }
        }

        return response()->json([
            'data' => [
                'valid' => count($errors) === 0,
                'cart' => $snapshot,
                'errors' => $errors,
                'priceChanged' => false,
            ],
        ]);
    }
}
