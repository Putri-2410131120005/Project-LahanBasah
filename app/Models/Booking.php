<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Booking extends Model
{
    protected $guarded = ['*'];
    protected $casts = ['visit_date' => 'date', 'activities' => 'array', 'total_amount' => 'integer'];
    public function payments(): HasMany { return $this->hasMany(Payment::class); }
}
