<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerSocialAccount extends Model
{
    protected $fillable = [
        'provider',
        'provider_email',
        'email_verified',
        'avatar_url',
    ];

    protected $guarded = [
        'id',
        'customer_id',
        'provider_user_id',
    ];

    protected function casts(): array
    {
        return [
            'email_verified' => 'boolean',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
