<?php

namespace App\Models;

use App\Enums\BloodGroup;
use App\Enums\Sex;
use Database\Factories\DonorProfileFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Informations propres à un donneur (une ligne par utilisateur de rôle donneur).
 */
#[Fillable(['user_id', 'blood_group', 'sex', 'birth_date', 'availability', 'alerts_enabled'])]
class DonorProfile extends Model
{
    /** @use HasFactory<DonorProfileFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'blood_group' => BloodGroup::class,
            'sex' => Sex::class,
            'birth_date' => 'date',
            'alerts_enabled' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
