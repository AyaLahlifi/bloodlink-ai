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

    /** Part du seuil en dessous de laquelle le stock devient critique. */
    public const CRITICAL_RATIO = 0.75;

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
     * Niveau affiché dans l'écran Stocks :
     * - suffisant : la quantité atteint le seuil ;
     * - faible : sous le seuil ;
     * - critique : sous 75 % du seuil (ex. 6 poches pour un seuil de 10).
     */
    public function level(): string
    {
        return match (true) {
            $this->quantity >= $this->threshold => 'suffisant',
            $this->quantity >= $this->threshold * self::CRITICAL_RATIO => 'faible',
            default => 'critique',
        };
    }

    /**
     * @return BelongsTo<Center, $this>
     */
    public function center(): BelongsTo
    {
        return $this->belongsTo(Center::class);
    }
}
