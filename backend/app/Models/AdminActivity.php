<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdminActivity extends Model
{
    protected $fillable = [
        'action',
        'details',
        'admin_id',
        'admin_name',
    ];

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->id,
            'action' => $this->action,
            'details' => $this->details,
            'adminId' => (string) ($this->admin_id ?? ''),
            'adminName' => $this->admin_name,
            'timestamp' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
