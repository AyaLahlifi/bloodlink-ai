<?php

namespace App\Models;

use Database\Factories\SlotFactory;
use App\Enums\AppointmentStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Créneau horaire proposé par un centre, avec un nombre de places limité.
 */
#[Fillable(['center_id', 'campaign_id', 'starts_at', 'ends_at', 'capacity'])]
class Slot extends Model
{
    /** @use HasFactory<SlotFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'capacity' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Center, $this>
     */
    public function center(): BelongsTo
    {
        return $this->belongsTo(Center::class);
    }

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /**
     * @return HasMany<Appointment, $this>
     */
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }
        /**
     * Rendez-vous qui occupent une place : tous sauf les annulés.
     *
     * @return HasMany<Appointment, $this>
     */
    public function activeAppointments(): HasMany
    {
        return $this->appointments()->where('status', '!=', AppointmentStatus::Cancelled);
    }
}
