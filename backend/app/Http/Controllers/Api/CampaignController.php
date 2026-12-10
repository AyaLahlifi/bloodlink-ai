<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Campagnes de collecte (US2) : page publique /campagnes, sans connexion.
 */
class CampaignController extends Controller
{
    /**
     * ?city= (facultatif) → campagnes en cours ou à venir, triées par date de début.
     * Tableau direct, non paginé : [{id, title, location, starts_on, ends_on, center: {id, name, city}}]
     */
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'city' => ['sometimes', 'string', 'max:100'],
        ]);

        $campaigns = Campaign::with('center')
            ->whereDate('ends_on', '>=', today())                 // les campagnes terminées disparaissent
            ->when($data['city'] ?? null, fn ($query, $city) => $query->whereHas('center', fn ($center) => $center->where('city', $city)))
            ->orderBy('starts_on')
            ->orderBy('id')
            ->get()
            ->map(fn (Campaign $campaign) => [
                'id' => $campaign->id,
                'title' => $campaign->title,
                'location' => $campaign->location,
                'starts_on' => $campaign->starts_on->toDateString(),
                'ends_on' => $campaign->ends_on->toDateString(),
                'center' => $campaign->center->only(['id', 'name', 'city']),
            ]);

        return response()->json($campaigns);
    }
}