<?php

namespace App\Models;

use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\Urgency;
use App\Enums\AppointmentStatus;
use Database\Factories\BloodRequestFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Demande de sang publiée par un responsable de centre.
 * Les demandes clôturées servent d'historique pour les prévisions.
 */
#[Fillable([
    'center_id', 'created_by', 'blood_group', 'quantity', 'urgency', 'city',
    'message', 'status', 'requested_at', 'deadline_at', 'notified_count',
])]
class BloodRequest extends Model
{
    /** @use HasFactory<BloodRequestFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'blood_group' => BloodGroup::class,
            'urgency' => Urgency::class,
            'status' => BloodRequestStatus::class,
            'quantity' => 'integer',
            'notified_count' => 'integer',
            'requested_at' => 'datetime',
            'deadline_at' => 'datetime',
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
     * Responsable qui a publié la demande.
     *
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<Appointment, $this>
     */
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

        /**
     * Réservations reçues grâce à la demande (N3) : RDV liés à la demande, sauf les annulés.
     * Un RDV honoré (don fait) compte toujours comme une réponse.
     *
     * @return HasMany<Appointment, $this>
     */
    public function bookings(): HasMany
    {
        return $this->appointments()->where('status', '!=', AppointmentStatus::Cancelled);
    }


    /**
     * @return HasMany<Notification, $this>
     */
    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class);
    }
}
