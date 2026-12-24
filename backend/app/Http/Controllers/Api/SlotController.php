<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SlotResource;
use App\Models\BloodRequest;
use App\Models\Campaign;
use App\Models\Slot;
use App\Services\EligibilityService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Créneaux de don à venir, pour la page de réservation du donneur (US6).
 */
class SlotController extends Controller
{
    /**
     * ?center_id=1 : créneaux d'un centre.
     * ?blood_request_id=5 : créneaux du centre de la demande, jusqu'à sa date limite
     * (le bouton « Réserver un créneau » d'une alerte).
     * ?campaign_id=3 : seulement les créneaux de cette campagne, jusqu'à son dernier jour
     * (le bouton « Participer » de la page /campagnes, T7).
     * Les créneaux complets sont renvoyés avec remaining = 0 : le front les grise.
     * meta.can_book vaut false tant que le donneur n'est pas éligible (réservation refusée en 422).
     */
    public function index(Request $request, EligibilityService $eligibility): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'center_id' => ['sometimes', 'integer', 'exists:centers,id'],
            'blood_request_id' => ['sometimes', 'integer', 'exists:blood_requests,id'],
            'campaign_id' => ['sometimes', 'integer', 'exists:campaigns,id'],
        ]);

        $need = isset($filters['blood_request_id']) ? BloodRequest::find($filters['blood_request_id']) : null;
        $campaign = isset($filters['campaign_id']) ? Campaign::find($filters['campaign_id']) : null;

        // Jusqu'où chercher : date limite de la demande, sinon fin de la campagne, sinon 14 jours
        $until = $need?->deadline_at ?? $campaign?->ends_on->copy()->endOfDay() ?? now()->addDays(14);

        $slots = Slot::with(['center', 'campaign'])
            ->withCount('activeAppointments')
            ->where('starts_at', '>', now())
            ->where('starts_at', '<=', $until)
            ->when($need?->center_id ?? $filters['center_id'] ?? null, fn ($query, $centerId) => $query->where('center_id', $centerId))
            ->when($campaign, fn ($query) => $query->where('campaign_id', $campaign->id))
            ->orderBy('starts_at')
            ->get();

        // Le front grise « Réserver » quand can_book vaut false et affiche next_possible_date
        $donor = $request->user()->load('donorProfile');
        $reason = $eligibility->ineligibilityReason($donor, now());

        return SlotResource::collection($slots)->additional(['meta' => [
            'can_book' => $reason === null,
            'next_possible_date' => $reason === 'delai' ? $eligibility->nextPossibleDate($donor)?->toDateString() : null,
        ]]);
    }
}