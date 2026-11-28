<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    protected $fillable = [
        'order_id',
        'product_id',
        'variant_id',
        'product_name',
        'variant_name',
        'quantity',
        'price_paise',
        'mrp_paise',
        'image',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'price_paise' => 'integer',
            'mrp_paise' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function toApiArray(): array
    {
        return [
            'productId' => (string) $this->product_id,
            'variantId' => $this->variant_id ? (string) $this->variant_id : null,
            'productName' => $this->product_name,
            'variantName' => $this->variant_name,
            'quantity' => (int) $this->quantity,
            'pricePaise' => (int) $this->price_paise,
            'mrpPaise' => (int) $this->mrp_paise,
            'image' => $this->image ?? '',
        ];
    }
}
