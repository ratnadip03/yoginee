<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $fillable = [
        'code',
        'discount_type',
        'discount_value',
        'min_order_paise',
        'max_discount_paise',
        'start_date',
        'expiry_date',
        'usage_limit',
        'used_count',
        'product_ids',
        'category_ids',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'integer',
            'min_order_paise' => 'integer',
            'max_discount_paise' => 'integer',
            'start_date' => 'datetime',
            'expiry_date' => 'datetime',
            'usage_limit' => 'integer',
            'used_count' => 'integer',
            'product_ids' => 'array',
            'category_ids' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->id,
            'code' => $this->code,
            'discountType' => $this->discount_type,
            'discountValue' => (int) $this->discount_value,
            'minOrderPaise' => (int) $this->min_order_paise,
            'maxDiscountPaise' => $this->max_discount_paise !== null ? (int) $this->max_discount_paise : null,
            'startDate' => $this->start_date?->toIso8601String(),
            'expiryDate' => $this->expiry_date?->toIso8601String(),
            'usageLimit' => (int) $this->usage_limit,
            'usedCount' => (int) $this->used_count,
            'productIds' => $this->product_ids ?? [],
            'categoryIds' => $this->category_ids ?? [],
            'isActive' => (bool) $this->is_active,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
