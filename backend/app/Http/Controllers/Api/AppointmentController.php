<?php

namespace App\Http\Controllers\Api;

use App\Enums\AppointmentStatus;
use App\Enums\BloodRequestStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Slot;
use App\Services\EligibilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Rendez-vous côté donneur : réserver, annuler, consulter (US6).
 */
class AppointmentController extends Controller
{
    /**
     * Ses rendez-vous, du plus récent au plus ancien. Le front sépare « à venir » et « passés »
     * avec slot.starts_at, et affiche « Annuler » si can_cancel vaut true.
     */
    public function mine(Request $request): AnonymousResourceCollection
    {
        $appointments = $request->user()->appointments()
            ->with(self::relations())
            ->join('slots', 'slots.id', '=', 'appointments.slot_id')
            ->orderByDesc('slots.starts_at')
            ->select('appointments.*')
            ->get();

        return AppointmentResource::collection($appointments);
    }

    /**
     * Réserve une place. Refus (422) si : créneau passé ou complet, donneur non éligible
     * aujourd'hui (délai depuis le dernier don) ou à la date du créneau, rendez-vous déjà prévu, ou demande liée close / d'un autre centre.
     */
    public function store(Request $request, EligibilityService $eligibility): JsonResponse
    {
        $data = $request->validate([
            'slot_id' => ['required', 'integer', 'exists:slots,id'],
            'blood_request_id' => ['sometimes', 'nullable', 'integer', 'exists:blood_requests,id'],
        ]);

        $donor = $request->user()->load('donorProfile');
        $slot = Slot::findOrFail($data['slot_id']);
        $need = isset($data['blood_request_id']) ? BloodRequest::find($data['blood_request_id']) : null;

        if ($slot->starts_at->isPast()) {
            $this->refuse('slot_id', 'Ce créneau est déjà passé.');
        }

        if ($need !== null) {
            if ($need->status !== BloodRequestStatus::Open || $need->deadline_at->isPast()) {
                $this->refuse('blood_request_id', "Cette demande n'est plus ouverte.");
            }
            if ($need->center_id !== $slot->center_id) {
                $this->refuse('slot_id', "Ce créneau n'est pas dans le centre de la demande.");
            }
            if ($slot->starts_at->greaterThan($need->deadline_at)) {
                $this->refuse('slot_id', 'Ce créneau est après la date limite de la demande.');
            }
        }

        // Règles fixes de Laravel (US12) : un donneur non éligible AUJOURD'HUI ne peut rien réserver
        // (don ou campagne), même pour un créneau lointain. Dès que son délai est écoulé, il réserve
        // comme d'habitude. On vérifie aussi la date du créneau (ex. 65 ans atteints avant ce jour-là).
        $reason = $eligibility->ineligibilityReason($donor, now())
            ?? $eligibility->ineligibilityReason($donor, $slot->starts_at);
        if ($reason !== null) {
            $next = $reason === 'delai' ? $eligibility->nextPossibleDate($donor) : null;
            $this->refuse('slot_id', $next
                ? "Vous n'êtes pas encore éligible au don. Prochain don possible le ".$next->format('d/m/Y').'.'
                : "Vous ne remplissez pas les conditions d'âge pour donner.");
        }

        $alreadyBooked = $donor->appointments()
            ->whereIn('status', [AppointmentStatus::Pending, AppointmentStatus::Confirmed])
            ->whereHas('slot', fn ($query) => $query->where('starts_at', '>', now()))
            ->exists();
        if ($alreadyBooked) {
            $this->refuse('slot_id', 'Vous avez déjà un rendez-vous à venir. Annulez-le pour en réserver un autre.');
        }

        // Transaction + verrou sur le créneau : deux donneurs ne peuvent pas prendre la dernière place en même temps
        $appointment = DB::transaction(function () use ($slot, $donor, $need) {
            $locked = Slot::whereKey($slot->id)->lockForUpdate()->first();

            if ($locked->activeAppointments()->count() >= $locked->capacity) {
                $this->refuse('slot_id', 'Ce créneau est complet. Choisissez-en un autre.');
            }

            return Appointment::create([
                'user_id' => $donor->id,
                'slot_id' => $locked->id,
                'blood_request_id' => $need?->id,
                'status' => AppointmentStatus::Pending,
                'reserved_at' => now(),
            ]);
        });

        return (new AppointmentResource($appointment->load(self::relations())))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Annule un de ses rendez-vous à venir. 404 si ce n'est pas le sien.
     */
    public function cancel(Request $request, Appointment $appointment): AppointmentResource
    {
        abort_unless((int) $appointment->user_id === (int) $request->user()->id, 404);

        if (! in_array($appointment->status, [AppointmentStatus::Pending, AppointmentStatus::Confirmed], true)
            || $appointment->slot->starts_at->isPast()) {
            $this->refuse('status', 'Ce rendez-vous ne peut plus être annulé.');
        }

        $appointment->update(['status' => AppointmentStatus::Cancelled]);

        // Chargé après l'annulation pour que slot.remaining compte la place libérée
        return new AppointmentResource($appointment->load(self::relations()));
    }

    /**
     * Relations affichées avec un rendez-vous. Le compte des places prises sert à calculer slot.remaining.
     *
     * @return array<int|string, mixed>
     */
    private static function relations(): array
    {
        return [
            'slot' => fn ($query) => $query->withCount('activeAppointments'),
            'slot.center',
            'slot.campaign',
            'bloodRequest',
        ];
    }

    /**
     * Erreur 422 au format habituel de Laravel : { message, errors: { champ: [message] } }.
     */
    private function refuse(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => [$message]]);
    }
}