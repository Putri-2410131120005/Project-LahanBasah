<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    protected $guarded = ['*'];
    protected $hidden = ['provider_details'];
    protected $casts = ['amount' => 'integer', 'provider_details' => 'array', 'expires_at' => 'datetime', 'paid_at' => 'datetime'];
    public function booking(): BelongsTo { return $this->belongsTo(Booking::class); }
}
