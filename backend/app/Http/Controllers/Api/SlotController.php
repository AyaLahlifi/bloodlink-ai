<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SlotResource;
use App\Models\BloodRequest;
use App\Models\Slot;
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
     * Les créneaux complets sont renvoyés avec remaining = 0 : le front les grise.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'center_id' => ['sometimes', 'integer', 'exists:centers,id'],
            'blood_request_id' => ['sometimes', 'integer', 'exists:blood_requests,id'],
        ]);

        $need = isset($filters['blood_request_id']) ? BloodRequest::find($filters['blood_request_id']) : null;

        $slots = Slot::with(['center', 'campaign'])
            ->withCount('activeAppointments')
            ->where('starts_at', '>', now())
            ->where('starts_at', '<=', $need?->deadline_at ?? now()->addDays(14))
            ->when($need?->center_id ?? $filters['center_id'] ?? null, fn ($query, $centerId) => $query->where('center_id', $centerId))
            ->orderBy('starts_at')
            ->get();

        return SlotResource::collection($slots);
    }
}