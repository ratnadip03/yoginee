<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerAddress extends Model
{
    protected $fillable = [
        'name',
        'phone',
        'email',
        'house_number',
        'street',
        'area',
        'city',
        'state',
        'pin_code',
        'is_default',
    ];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'houseNumber' => $this->house_number,
            'street' => $this->street,
            'area' => $this->area,
            'city' => $this->city,
            'state' => $this->state,
            'pinCode' => $this->pin_code,
            'isDefault' => (bool) $this->is_default,
        ];
    }
}
