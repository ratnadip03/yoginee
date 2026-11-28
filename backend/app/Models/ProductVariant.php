<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductVariant extends Model
{
    protected $fillable = [
        'product_id',
        'name',
        'sku',
        'mrp_paise',
        'price_paise',
        'stock',
        'is_default',
    ];

    protected function casts(): array
    {
        return [
            'mrp_paise' => 'integer',
            'price_paise' => 'integer',
            'stock' => 'integer',
            'is_default' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'sku' => $this->sku,
            'mrpPaise' => (int) $this->mrp_paise,
            'pricePaise' => (int) $this->price_paise,
            'stock' => (int) $this->stock,
            'isDefault' => (bool) $this->is_default,
        ];
    }
}
