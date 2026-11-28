<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'sku',
        'description',
        'short_description',
        'ingredients',
        'usage',
        'safety_info',
        'additional_details',
        'mrp_paise',
        'price_paise',
        'stock',
        'low_stock_threshold',
        'images',
        'video_url',
        'badge',
        'is_featured',
        'is_best_seller',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'mrp_paise' => 'integer',
            'price_paise' => 'integer',
            'stock' => 'integer',
            'low_stock_threshold' => 'integer',
            'images' => 'array',
            'is_featured' => 'boolean',
            'is_best_seller' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class)->orderBy('id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function approvedReviews(): HasMany
    {
        return $this->hasMany(Review::class)->where('status', 'approved');
    }

    public function toApiArray(): array
    {
        $this->loadMissing('variants');

        $approvedCount = $this->approvedReviews()->count();
        $avgRating = $approvedCount > 0 ? round((float) $this->approvedReviews()->avg('rating'), 1) : 4.8;

        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'sku' => $this->sku,
            'categoryId' => (string) $this->category_id,
            'description' => $this->description,
            'shortDescription' => $this->short_description ?? '',
            'ingredients' => $this->ingredients ?? '',
            'usage' => $this->usage ?? '',
            'safetyInfo' => $this->safety_info ?? '',
            'additionalDetails' => $this->additional_details,
            'mrpPaise' => (int) $this->mrp_paise,
            'pricePaise' => (int) $this->price_paise,
            'stock' => (int) $this->stock,
            'lowStockThreshold' => (int) $this->low_stock_threshold,
            'variants' => $this->variants->map(fn (ProductVariant $v) => $v->toApiArray())->values()->all(),
            'images' => $this->images ?? [],
            'videoUrl' => $this->video_url,
            'badge' => $this->badge ?? '',
            'isFeatured' => (bool) $this->is_featured,
            'isBestSeller' => (bool) $this->is_best_seller,
            'status' => $this->status,
            'averageRating' => $avgRating,
            'reviewCount' => $approvedCount,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
