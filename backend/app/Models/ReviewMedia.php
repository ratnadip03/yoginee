<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReviewMedia extends Model
{
    protected $table = 'review_media';

    protected $fillable = [
        'review_id',
        'media_type',
        'file_path',
        'thumbnail_path',
        'caption',
    ];

    public function review(): BelongsTo
    {
        return $this->belongsTo(Review::class);
    }

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->id,
            'reviewId' => (string) $this->review_id,
            'mediaType' => $this->media_type,
            'filePath' => $this->file_path,
            'thumbnailPath' => $this->thumbnail_path ?? $this->file_path,
            'caption' => $this->caption ?? '',
        ];
    }
}
