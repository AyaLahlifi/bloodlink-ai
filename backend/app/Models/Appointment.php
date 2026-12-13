<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use Database\Factories\AppointmentFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Rendez-vous : un donneur réserve un créneau, éventuellement pour répondre à une demande.
 */
#[Fillable(['user_id', 'slot_id', 'blood_request_id', 'status', 'reserved_at'])]
class Appointment extends Model
{
    /** @use HasFactory<AppointmentFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => AppointmentStatus::class,
            'reserved_at' => 'datetime',
        ];
    }

    /**
     * Le donneur.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Slot, $this>
     */
    public function slot(): BelongsTo
    {
        return $this->belongsTo(Slot::class);
    }

    /**
     * @return BelongsTo<BloodRequest, $this>
     */
    public function bloodRequest(): BelongsTo
    {
        return $this->belongsTo(BloodRequest::class);
    }

    /**
     * Notifications envoyées au donneur pour ce rendez-vous (confirmation, annulation, rappel).
     *
     * @return HasMany<Notification, $this>
     */
    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

        /**
     * Rendez-vous d'un centre pour une journée (tableau de bord et page « Rendez-vous », US7).
     * Exemple : Appointment::forCenterOn($centerId, today())->get()
     *
     * @param  Builder<Appointment>  $query
     */
    public function scopeForCenterOn(Builder $query, int $centerId, Carbon $day): void
    {
        $query->whereHas('slot', fn (Builder $slot) => $slot
            ->where('center_id', $centerId)
            ->whereBetween('starts_at', [$day->copy()->startOfDay(), $day->copy()->endOfDay()]));
    }

    /**
     * @return HasOne<Donation, $this>
     */
    public function donation(): HasOne
    {
        return $this->hasOne(Donation::class);
    }
}
