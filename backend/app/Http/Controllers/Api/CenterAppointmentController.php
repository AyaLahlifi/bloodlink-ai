<?php

namespace App\Http\Controllers\Api;

use App\Enums\AppointmentStatus;
use App\Enums\NotificationType;
use App\Http\Controllers\Controller;
use App\Http\Resources\CenterAppointmentResource;
use App\Models\Appointment;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Rendez-vous côté centre : liste du jour, confirmation, annulation (US7).
 * Réservé au responsable et au personnel médical, et seulement pour LEUR centre.
 */
class CenterAppointmentController extends Controller
{
    /**
     * Relations utilisées par CenterAppointmentResource.
     */
    public const RELATIONS = ['slot', 'user.donorProfile', 'bloodRequest'];

    /**
     * ?date=2026-12-09 (par défaut : aujourd'hui). Triés par heure. Les annulés sont inclus :
     * le front peut les afficher barrés ou les filtrer avec status.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'date' => ['sometimes', 'date_format:Y-m-d'],
        ]);

        $day = isset($data['date']) ? Carbon::parse($data['date']) : today();

        $appointments = Appointment::forCenterOn($request->user()->center_id, $day)
            ->with(self::RELATIONS)
            ->get()
            ->sortBy(fn (Appointment $appointment) => $appointment->slot->starts_at)
            ->values();

        return CenterAppointmentResource::collection($appointments);
    }

    /**
     * { status: "confirme" | "annule" }. Le donneur reçoit une notification dans sa cloche.
     * « honore » n'est pas accepté ici : il sera posé par l'enregistrement du don (POST /donations).
     */
    public function update(Request $request, Appointment $appointment): CenterAppointmentResource
    {
        $appointment->load(self::RELATIONS);

        // 404 plutôt que 403 : on ne révèle pas l'existence des RDV d'un autre centre
        abort_unless($appointment->slot->center_id === $request->user()->center_id, 404);

        $data = $request->validate([
            'status' => ['required', Rule::in([AppointmentStatus::Confirmed->value, AppointmentStatus::Cancelled->value])],
        ]);
        $status = AppointmentStatus::from($data['status']);

        $allowed = match ($status) {
            AppointmentStatus::Confirmed => $appointment->status === AppointmentStatus::Pending,
            default => in_array($appointment->status, [AppointmentStatus::Pending, AppointmentStatus::Confirmed], true),
        };
        if (! $allowed || $appointment->slot->starts_at->isPast()) {
            throw ValidationException::withMessages([
                'status' => ['Ce rendez-vous ne peut plus passer au statut « '.$status->value.' ».'],
            ]);
        }

        $appointment->update(['status' => $status]);

        $when = $appointment->slot->starts_at->format('d/m/Y à H:i');
        Notification::create([
            'user_id' => $appointment->user_id,
            'appointment_id' => $appointment->id,
            'type' => $status === AppointmentStatus::Confirmed
                ? NotificationType::AppointmentConfirmation
                : NotificationType::AppointmentCancellation,
            'message' => $status === AppointmentStatus::Confirmed
                ? "Votre rendez-vous du {$when} est confirmé par le centre."
                : "Votre rendez-vous du {$when} a été annulé par le centre. Vous pouvez réserver un autre créneau.",
        ]);

        return new CenterAppointmentResource($appointment);
    }
}