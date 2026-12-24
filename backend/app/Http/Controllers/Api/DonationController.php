<?php

namespace App\Http\Controllers\Api;

use App\Enums\AppointmentStatus;
use App\Enums\DonationStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\DonationResource;
use App\Models\Appointment;
use App\Models\Donation;
use App\Models\Stock;
use App\Services\EligibilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Dons de sang (US10).
 * - Le centre (personnel médical ou responsable) enregistre le don fait pendant un rendez-vous.
 * - Le donneur consulte l'historique de ses dons.
 */
class DonationController extends Controller
{
    /** Volume standard d'une poche de sang total. */
    public const DEFAULT_VOLUME_ML = 450;

    /**
     * { appointment_id, volume_ml? } → 201 + { donation, stock }.
     * En une seule transaction : le don est créé, le RDV passe à « honore »
     * et le stock du groupe du donneur gagne une poche.
     */
    public function store(Request $request, EligibilityService $eligibility): JsonResponse
    {
        $data = $request->validate([
            'appointment_id' => ['required', 'integer', 'exists:appointments,id'],
            'volume_ml' => ['sometimes', 'integer', 'min:100', 'max:500'],
        ]);

        $appointment = Appointment::with(['slot', 'user.donorProfile'])->findOrFail($data['appointment_id']);
        $centerId = $request->user()->center_id;

        // 404 plutôt que 403 : on ne révèle pas l'existence des RDV d'un autre centre
        abort_unless($appointment->slot->center_id === $centerId, 404);

        $this->ensureCanBeRecorded($appointment, $eligibility);

        $donor = $appointment->user;
        $group = $donor->donorProfile->blood_group;

        [$donation, $stock] = DB::transaction(function () use ($appointment, $donor, $group, $centerId, $data, $request) {
            $donation = Donation::create([
                'user_id' => $donor->id,
                'center_id' => $centerId,
                'appointment_id' => $appointment->id,
                'validated_by' => $request->user()->id,
                'blood_group' => $group,
                'volume_ml' => $data['volume_ml'] ?? self::DEFAULT_VOLUME_ML,
                'status' => DonationStatus::Validated,
                'donated_at' => today(),
            ]);

            $appointment->update(['status' => AppointmentStatus::Honored]);

            // Une poche de plus. La ligne est créée si le centre ne suivait pas encore ce groupe.
            $stock = Stock::lockForUpdate()->firstOrCreate(
                ['center_id' => $centerId, 'blood_group' => $group],
                ['quantity' => 0, 'threshold' => 10],
            );
            $stock->increment('quantity');

            return [$donation, $stock];
        });

        return response()->json([
            'donation' => (new DonationResource($donation->load('center')))->resolve($request),
            'stock' => [
                'id' => $stock->id,
                'blood_group' => $stock->blood_group,
                'quantity' => $stock->quantity,
                'threshold' => $stock->threshold,
                'level' => $stock->level(),
            ],
        ], 201);
    }

    /**
     * Historique du donneur connecté, du plus récent au plus ancien.
     */
    public function mine(Request $request): AnonymousResourceCollection
    {
        $donations = $request->user()->donations()
            ->with('center')
            ->orderByDesc('donated_at')
            ->orderByDesc('id')
            ->get();

        return DonationResource::collection($donations);
    }

    /**
     * Règles fixes, vérifiées par Laravel (jamais par l'IA).
     */
    private function ensureCanBeRecorded(Appointment $appointment, EligibilityService $eligibility): void
    {
        $fail = fn (string $message) => throw ValidationException::withMessages(['appointment_id' => [$message]]);

        if (! in_array($appointment->status, [AppointmentStatus::Pending, AppointmentStatus::Confirmed], true)) {
            $fail($appointment->status === AppointmentStatus::Honored
                ? 'Le don de ce rendez-vous est déjà enregistré.'
                : 'Ce rendez-vous est annulé : aucun don ne peut être enregistré.');
        }

        if ($appointment->slot->starts_at->isAfter(today()->endOfDay())) {
            $fail('Le don ne peut être enregistré que le jour du rendez-vous ou après.');
        }

        if ($appointment->user->donorProfile?->blood_group === null) {
            $fail('Le groupe sanguin du donneur n\'est pas renseigné.');
        }

        if (! $eligibility->isEligible($appointment->user, today())) {
            $next = $eligibility->nextPossibleDate($appointment->user);
            $fail($next !== null && $next->isAfter(today())
                ? 'Le donneur n\'est pas encore éligible : prochain don possible le '.$next->format('d/m/Y').'.'
                : 'Le donneur ne remplit pas les conditions d\'âge pour donner.');
        }
    }
}