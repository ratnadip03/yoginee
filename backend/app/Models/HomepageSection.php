<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomepageSection extends Model
{
    protected $fillable = [
        'type',
        'title',
        'subtitle',
        'is_visible',
        'sort_order',
        'data',
    ];

    protected function casts(): array
    {
        return [
            'is_visible' => 'boolean',
            'sort_order' => 'integer',
            'data' => 'array',
        ];
    }

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'subtitle' => $this->subtitle,
            'isVisible' => (bool) $this->is_visible,
            'sortOrder' => (int) $this->sort_order,
            'data' => $this->data,
        ];
    }
}
