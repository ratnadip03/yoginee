<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\SiteSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class CartCalculator
{
    public static function resolveCart(?Customer $customer, string $sessionId, bool $createIfMissing = true): ?Cart
    {
        if ($customer) {
            $cart = Cart::where('customer_id', $customer->id)->first();
            if (! $cart && $createIfMissing) {
                $cart = Cart::create(['customer_id' => $customer->id]);
            }

            return $cart;
        }

        if ($sessionId !== '') {
            $cart = Cart::whereNull('customer_id')->where('session_id', $sessionId)->first();
            if (! $cart && $createIfMissing) {
                $cart = Cart::create(['session_id' => $sessionId]);
            }

            return $cart;
        }

        return null;
    }

    public static function mergeGuestCartIntoCustomer(string $oldSessionId, Customer $customer): void
    {
        if ($oldSessionId === '') {
            return;
        }

        $guestCart = Cart::whereNull('customer_id')->where('session_id', $oldSessionId)->with('items')->first();
        if (! $guestCart || $guestCart->items->isEmpty()) {
            return;
        }

        DB::transaction(function () use ($guestCart, $customer): void {
            $customerCart = Cart::firstOrCreate(['customer_id' => $customer->id]);

            foreach ($guestCart->items as $guestItem) {
                $variantKey = $guestItem->variant_id ? (int) $guestItem->variant_id : 0;
                $existing = CartItem::where('cart_id', $customerCart->id)
                    ->where('product_id', $guestItem->product_id)
                    ->where('variant_key', $variantKey)
                    ->first();

                if ($existing) {
                    $existing->update(['quantity' => min(50, $existing->quantity + $guestItem->quantity)]);
                } else {
                    CartItem::create([
                        'cart_id' => $customerCart->id,
                        'product_id' => $guestItem->product_id,
                        'variant_id' => $guestItem->variant_id,
                        'variant_key' => $variantKey,
                        'quantity' => min(50, $guestItem->quantity),
                    ]);
                }
            }

            if (! $customerCart->coupon_code && $guestCart->coupon_code) {
                $customerCart->update(['coupon_code' => $guestCart->coupon_code]);
            }

            $guestCart->delete();
        });
    }

    public static function validateCoupon(?string $code, int $subtotalPaise, array $cartItems = []): array
    {
        $clean = strtoupper(trim((string) $code));
        if ($clean === '') {
            return ['valid' => false, 'discount' => 0, 'message' => 'Enter a coupon code.'];
        }

        $coupon = Coupon::where('code', $clean)->first();
        if (! $coupon || ! $coupon->is_active) {
            return ['valid' => false, 'discount' => 0, 'message' => 'Invalid or inactive coupon code.'];
        }

        $now = now();
        if ($coupon->start_date && $coupon->start_date->isAfter($now)) {
            return ['valid' => false, 'discount' => 0, 'message' => 'This coupon is not active yet.'];
        }
        if ($coupon->expiry_date && $coupon->expiry_date->isBefore($now)) {
            return ['valid' => false, 'discount' => 0, 'message' => 'This coupon has expired.'];
        }
        if ($coupon->used_count >= $coupon->usage_limit) {
            return ['valid' => false, 'discount' => 0, 'message' => 'Coupon usage limit reached.'];
        }
        if ($subtotalPaise < $coupon->min_order_paise) {
            $minRs = (int) ceil($coupon->min_order_paise / 100);
            return ['valid' => false, 'discount' => 0, 'message' => "Minimum order of ₹{$minRs} required."];
        }

        $discount = 0;
        if ($coupon->discount_type === 'percentage') {
            $discount = (int) round(($subtotalPaise * $coupon->discount_value) / 100);
            if ($coupon->max_discount_paise !== null) {
                $discount = min($discount, (int) $coupon->max_discount_paise);
            }
        } else {
            $discount = min((int) $coupon->discount_value, $subtotalPaise);
        }

        return ['valid' => true, 'discount' => max(0, $discount), 'message' => "Coupon {$clean} applied!"];
    }

    public static function toCartResponse(?Cart $cart): array
    {
        if (! $cart) {
            return [
                'items' => [],
                'couponCode' => null,
                'couponDiscountPaise' => 0,
                'subtotalPaise' => 0,
                'shippingPaise' => 0,
                'totalPaise' => 0,
            ];
        }

        // Tight column-projected eager loading avoids pulling large TEXT/JSON columns or unused variants
        $cart->load([
            'items:id,cart_id,product_id,variant_id,quantity',
            'items.product:id,status,price_paise,mrp_paise,stock',
            'items.variant:id,product_id,price_paise,mrp_paise,stock',
        ]);

        // Only query default variants if any cart item has no explicit variant_id
        $fallbackVariantMap = [];
        $nullVariantProductIds = $cart->items
            ->filter(fn ($i) => $i->variant_id === null && $i->product !== null)
            ->pluck('product_id')
            ->unique()
            ->values();

        if ($nullVariantProductIds->isNotEmpty()) {
            $variants = ProductVariant::select('id', 'product_id', 'price_paise', 'mrp_paise', 'is_default')
                ->whereIn('product_id', $nullVariantProductIds)
                ->orderByDesc('is_default')
                ->orderBy('id')
                ->get();
            foreach ($variants as $v) {
                if (! isset($fallbackVariantMap[$v->product_id])) {
                    $fallbackVariantMap[$v->product_id] = $v;
                }
            }
        }

        $shippingConfig = Cache::remember('site_settings:shipping', 60, function (): array {
            $s = SiteSetting::select('shipping_charge_paise', 'free_shipping_threshold_paise')->first();
            return [
                'shipping_charge_paise' => $s?->shipping_charge_paise ?? 4900,
                'free_shipping_threshold_paise' => $s?->free_shipping_threshold_paise ?? 49900,
            ];
        });

        $formattedItems = [];
        $subtotal = 0;

        foreach ($cart->items as $item) {
            $product = $item->product;
            if (! $product || $product->status !== 'published') {
                continue;
            }
            $variant = $item->variant ?? ($fallbackVariantMap[$product->id] ?? null);
            $pricePaise = $variant ? $variant->price_paise : $product->price_paise;
            $mrpPaise = $variant ? $variant->mrp_paise : $product->mrp_paise;

            $subtotal += $pricePaise * $item->quantity;

            $formattedItems[] = [
                'id' => (string) $item->id,
                'productId' => (string) $product->id,
                'variantId' => $variant ? (string) $variant->id : null,
                'quantity' => (int) $item->quantity,
                'pricePaise' => (int) $pricePaise,
                'mrpPaise' => (int) $mrpPaise,
            ];
        }

        $couponDiscount = 0;
        $activeCoupon = $cart->coupon_code;
        if ($activeCoupon && $subtotal > 0) {
            $res = self::validateCoupon($activeCoupon, $subtotal, $formattedItems);
            if ($res['valid']) {
                $couponDiscount = $res['discount'];
            } else {
                $activeCoupon = null;
            }
        }

        $shippingCharge = $shippingConfig['shipping_charge_paise'];
        $freeThreshold = $shippingConfig['free_shipping_threshold_paise'];
        $shipping = ($subtotal === 0 || $subtotal >= $freeThreshold) ? 0 : $shippingCharge;

        return [
            'items' => $formattedItems,
            'couponCode' => $activeCoupon,
            'couponDiscountPaise' => $couponDiscount,
            'subtotalPaise' => $subtotal,
            'shippingPaise' => $shipping,
            'totalPaise' => max(0, $subtotal - $couponDiscount + $shipping),
        ];
    }
}
