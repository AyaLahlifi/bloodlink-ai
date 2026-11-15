<?php

namespace App\Models;

use App\Enums\BloodGroup;
use Database\Factories\StockFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Stock d'un groupe sanguin dans un centre (quantités en poches).
 * Une seule ligne par couple (centre, groupe).
 */
#[Fillable(['center_id', 'blood_group', 'quantity', 'threshold'])]
class Stock extends Model
{
    /** @use HasFactory<StockFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'blood_group' => BloodGroup::class,
            'quantity' => 'integer',
            'threshold' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Center, $this>
     */
    public function center(): BelongsTo
    {
        return $this->belongsTo(Center::class);
    }
}
