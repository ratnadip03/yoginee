<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\SiteSetting;
use App\Services\CartCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    public function myOrders(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $orders = Order::with('items')
            ->where('customer_id', $customer->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $orders->map(fn (Order $o) => $o->toApiArray())->values(),
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $order = Order::with('items')->find($id);
        if (! $order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        // Enforce strict customer ownership
        if ((int) $order->customer_id !== (int) $customer->id) {
            return response()->json(['message' => 'Forbidden. You cannot view another customer\'s order.'], 403);
        }

        return response()->json(['data' => $order->toApiArray()]);
    }

    public function create(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.productId' => ['required'],
            'items.*.variantId' => ['nullable'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'shippingAddress' => ['required', 'array'],
            'shippingAddress.name' => ['required', 'string', 'min:2', 'max:120'],
            'shippingAddress.phone' => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
            'shippingAddress.email' => ['nullable', 'email', 'max:191'],
            'shippingAddress.houseNumber' => ['required', 'string', 'max:120'],
            'shippingAddress.street' => ['required', 'string', 'max:191'],
            'shippingAddress.area' => ['required', 'string', 'max:191'],
            'shippingAddress.city' => ['required', 'string', 'max:120'],
            'shippingAddress.state' => ['required', 'string', 'max:120'],
            'shippingAddress.pinCode' => ['required', 'string', 'regex:/^\d{6}$/'],
            'paymentMethod' => ['required', 'in:razorpay,cod'],
            'couponCode' => ['nullable', 'string', 'max:60'],
        ]);

        // If first-time Google customer lacked a phone number, persist their verified checkout mobile cleanly
        if (empty($customer->phone)) {
            $customer->phone = $validated['shippingAddress']['phone'];
            $customer->save();
        }

        $settings = SiteSetting::first();
        if ($validated['paymentMethod'] === 'cod' && $settings && ! $settings->cod_available) {
            return response()->json(['message' => 'Cash on Delivery is currently unavailable.'], 422);
        }

        $order = DB::transaction(function () use ($customer, $validated, $settings): Order {
            $subtotal = 0;
            $preparedItems = [];

            foreach ($validated['items'] as $line) {
                $product = Product::lockForUpdate()->findOrFail((int) $line['productId']);
                $variant = null;
                if (! empty($line['variantId'])) {
                    $variant = ProductVariant::where('id', (int) $line['variantId'])
                        ->where('product_id', $product->id)
                        ->lockForUpdate()
                        ->firstOrFail();
                }

                $qty = (int) $line['quantity'];
                $unitPrice = $variant ? $variant->price_paise : $product->price_paise;
                $unitMrp = $variant ? $variant->mrp_paise : $product->mrp_paise;

                $available = $variant ? $variant->stock : $product->stock;
                if ($available < $qty) {
                    abort(422, "Insufficient stock for {$product->name}.");
                }

                if ($variant) {
                    $variant->decrement('stock', $qty);
                }
                $product->decrement('stock', min($product->stock, $qty));

                $subtotal += $unitPrice * $qty;
                $preparedItems[] = [
                    'product_id' => $product->id,
                    'variant_id' => $variant?->id,
                    'product_name' => $product->name,
                    'variant_name' => $variant?->name,
                    'quantity' => $qty,
                    'price_paise' => $unitPrice,
                    'mrp_paise' => $unitMrp,
                    'image' => $product->images[0] ?? '',
                ];
            }

            $couponDiscount = 0;
            $appliedCoupon = null;
            if (! empty($validated['couponCode'])) {
                $check = CartCalculator::validateCoupon($validated['couponCode'], $subtotal);
                if ($check['valid']) {
                    $couponDiscount = $check['discount'];
                    $appliedCoupon = strtoupper(trim($validated['couponCode']));
                    Coupon::where('code', $appliedCoupon)->increment('used_count');
                }
            }

            $shippingCharge = $settings?->shipping_charge_paise ?? 4900;
            $freeThreshold = $settings?->free_shipping_threshold_paise ?? 49900;
            $shipping = $subtotal >= $freeThreshold ? 0 : $shippingCharge;
            $codCharge = $validated['paymentMethod'] === 'cod' ? ($settings?->cod_charge_paise ?? 0) : 0;
            $total = max(0, $subtotal - $couponDiscount + $shipping + $codCharge);

            $order = Order::create([
                'order_number' => 'YH'.now()->format('Ymd').strtoupper(Str::random(4)),
                'customer_id' => $customer->id,
                'subtotal_paise' => $subtotal,
                'shipping_paise' => $shipping,
                'cod_charge_paise' => $codCharge,
                'coupon_code' => $appliedCoupon,
                'coupon_discount_paise' => $couponDiscount,
                'total_paise' => $total,
                'payment_method' => $validated['paymentMethod'],
                'payment_status' => 'pending',
                'refund_status' => 'none',
                'fulfillment_status' => 'placed',
                'status_history' => [[
                    'fromStatus' => '',
                    'toStatus' => 'placed',
                    'timestamp' => now()->toIso8601String(),
                    'note' => 'Order placed by customer',
                ]],
                'shipping_address' => $validated['shippingAddress'],
                'is_demo_order' => false,
            ]);

            foreach ($preparedItems as $itemData) {
                $order->items()->create($itemData);
            }

            $cart = Cart::where('customer_id', $customer->id)->first();
            if ($cart) {
                $cart->items()->delete();
                $cart->update(['coupon_code' => null]);
            }

            return $order;
        });

        return response()->json(['data' => $order->fresh('items')->toApiArray()], 201);
    }

    public function requestCancellation(Request $request, int $id): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();
        $validated = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:500']]);

        $order = Order::where('id', $id)->where('customer_id', $customer->id)->first();
        if (! $order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        if (! in_array($order->fulfillment_status, ['placed', 'confirmed'], true)) {
            return response()->json(['message' => 'This order can no longer be cancelled.'], 422);
        }

        $history = $order->status_history ?? [];
        $history[] = [
            'fromStatus' => $order->fulfillment_status,
            'toStatus' => 'cancelled',
            'timestamp' => now()->toIso8601String(),
            'note' => 'Customer cancellation: '.$validated['reason'],
        ];

        $order->update([
            'fulfillment_status' => 'cancelled',
            'status_history' => $history,
            'refund_status' => $order->payment_status === 'paid' ? 'requested' : $order->refund_status,
        ]);

        return response()->json(['data' => $order->fresh('items')->toApiArray()]);
    }

    public function requestReturn(Request $request, int $id): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();
        $validated = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:500']]);

        $order = Order::where('id', $id)->where('customer_id', $customer->id)->first();
        if (! $order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        if ($order->fulfillment_status !== 'delivered') {
            return response()->json(['message' => 'Returns are available only after delivery.'], 422);
        }

        $history = $order->status_history ?? [];
        $history[] = [
            'fromStatus' => $order->fulfillment_status,
            'toStatus' => 'return_requested',
            'timestamp' => now()->toIso8601String(),
            'note' => 'Return requested: '.$validated['reason'],
        ];

        $order->update([
            'fulfillment_status' => 'return_requested',
            'status_history' => $history,
        ]);

        return response()->json(['data' => $order->fresh('items')->toApiArray()]);
    }

    public function createRazorpayOrder(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();
        $validated = $request->validate(['orderId' => ['required', 'integer']]);

        $order = Order::where('id', (int) $validated['orderId'])->where('customer_id', $customer->id)->first();
        if (! $order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        $keyId = (string) env('RAZORPAY_KEY_ID', '');
        $keySecret = (string) env('RAZORPAY_KEY_SECRET', '');
        if ($keyId === '' || $keySecret === '') {
            return response()->json([
                'message' => 'Online Razorpay payments are not active in this development environment. Please select Cash on Delivery.',
            ], 503);
        }

        // Production Razorpay SDK call goes here using $keySecret server-side only
        return response()->json([
            'data' => [
                'razorpayOrderId' => $order->razorpay_order_id ?? 'order_'.Str::random(12),
                'amountPaise' => (int) $order->total_paise,
                'currency' => 'INR',
                'keyId' => $keyId,
                'orderNumber' => $order->order_number,
            ],
        ]);
    }

    public function verifyRazorpayPayment(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();
        $validated = $request->validate([
            'orderId' => ['required', 'integer'],
            'razorpay_order_id' => ['required', 'string'],
            'razorpay_payment_id' => ['required', 'string'],
            'razorpay_signature' => ['required', 'string'],
        ]);

        $order = Order::where('id', (int) $validated['orderId'])->where('customer_id', $customer->id)->first();
        if (! $order) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        $secret = (string) env('RAZORPAY_KEY_SECRET', '');
        if ($secret === '') {
            return response()->json(['message' => 'Razorpay secret is not configured.'], 503);
        }

        $expected = hash_hmac('sha256', $validated['razorpay_order_id'].'|'.$validated['razorpay_payment_id'], $secret);
        if (! hash_equals($expected, $validated['razorpay_signature'])) {
            return response()->json(['message' => 'Payment signature verification failed.'], 422);
        }

        $order->update([
            'payment_status' => 'paid',
            'razorpay_order_id' => $validated['razorpay_order_id'],
            'razorpay_payment_id' => $validated['razorpay_payment_id'],
        ]);

        return response()->json([
            'data' => [
                'verified' => true,
                'order' => $order->fresh('items')->toApiArray(),
            ],
        ]);
    }
}
