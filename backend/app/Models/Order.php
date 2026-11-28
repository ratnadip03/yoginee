<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'customer_id',
        'subtotal_paise',
        'shipping_paise',
        'cod_charge_paise',
        'coupon_code',
        'coupon_discount_paise',
        'total_paise',
        'payment_method',
        'payment_status',
        'refund_status',
        'refund_note',
        'fulfillment_status',
        'status_history',
        'shipping_address',
        'razorpay_order_id',
        'razorpay_payment_id',
        'is_demo_order',
    ];

    protected function casts(): array
    {
        return [
            'subtotal_paise' => 'integer',
            'shipping_paise' => 'integer',
            'cod_charge_paise' => 'integer',
            'coupon_discount_paise' => 'integer',
            'total_paise' => 'integer',
            'status_history' => 'array',
            'shipping_address' => 'array',
            'is_demo_order' => 'boolean',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function toApiArray(): array
    {
        $this->loadMissing('items');

        return [
            'id' => (string) $this->id,
            'orderNumber' => $this->order_number,
            'customerId' => $this->customer_id ? (string) $this->customer_id : '',
            'items' => $this->items->map(fn (OrderItem $i) => $i->toApiArray())->values()->all(),
            'subtotalPaise' => (int) $this->subtotal_paise,
            'shippingPaise' => (int) $this->shipping_paise,
            'codChargePaise' => (int) $this->cod_charge_paise,
            'couponCode' => $this->coupon_code,
            'couponDiscountPaise' => (int) $this->coupon_discount_paise,
            'totalPaise' => (int) $this->total_paise,
            'paymentMethod' => $this->payment_method,
            'paymentStatus' => $this->payment_status,
            'refundStatus' => $this->refund_status,
            'refundNote' => $this->refund_note,
            'fulfillmentStatus' => $this->fulfillment_status,
            'statusHistory' => $this->status_history ?? [],
            'shippingAddress' => $this->shipping_address ?? [],
            'razorpayOrderId' => $this->razorpay_order_id,
            'razorpayPaymentId' => $this->razorpay_payment_id,
            'isDemoOrder' => (bool) $this->is_demo_order,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
