<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EligibilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Éligibilité du donneur connecté (carte « Prochain don possible le … »).
 */
class EligibilityController extends Controller
{
    public function show(Request $request, EligibilityService $eligibility): JsonResponse
    {
        $donor = $request->user()->load('donorProfile');
        $next = $eligibility->nextPossibleDate($donor);
        $last = $donor->donations()->max('donated_at');

        return response()->json([
            'eligible' => $eligibility->isEligible($donor, now()),
            // null si éligible ; 'delai' (dernier don trop récent), 'age' ou 'profil'
            'reason' => $eligibility->ineligibilityReason($donor, now()),
            'next_possible_date' => $next?->toDateString(),
            'last_donation_at' => $last ? substr((string) $last, 0, 10) : null,
        ]);
    }
}