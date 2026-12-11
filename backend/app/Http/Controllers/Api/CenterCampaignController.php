<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Center;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

/**
 * Campagnes de collecte gérées par le responsable, pour SON centre (T5, US2).
 * La liste publique reste dans CampaignController::index.
 */
class CenterCampaignController extends Controller
{
    /**
     * Toutes les campagnes du centre (passées comprises), les plus récentes d'abord.
     */
    public function index(Request $request): JsonResponse
    {
        $center = $this->centerOf($request);

        $campaigns = Campaign::withCount('slots')
            ->where('center_id', $center->id)
            ->orderByDesc('starts_on')
            ->get()
            ->map(fn (Campaign $campaign) => $this->present($campaign));

        return response()->json($campaigns);
    }

    /**
     * Crée une campagne. Le centre vient du compte connecté, jamais de la requête.
     */
    public function store(Request $request): JsonResponse
    {
        $center = $this->centerOf($request);
        $data = $this->validateCampaign($request);

        $campaign = Campaign::create($data + ['center_id' => $center->id]);

        return response()->json($this->present($campaign->loadCount('slots')), 201);
    }

    /**
     * Modifie une campagne du centre. Ses créneaux doivent rester dans les nouvelles dates.
     */
    public function update(Request $request, Campaign $campaign): JsonResponse
    {
        $center = $this->centerOf($request);
        abort_unless($campaign->center_id === $center->id, 403, 'Cette campagne appartient à un autre centre.');

        $data = $this->validateCampaign($request);

        $slotsOutside = $campaign->slots()
            ->where(fn ($query) => $query
                ->whereDate('starts_at', '<', $data['starts_on'])
                ->orWhereDate('starts_at', '>', $data['ends_on']))
            ->exists();

        if ($slotsOutside) {
            throw ValidationException::withMessages([
                'starts_on' => 'Des créneaux de cette campagne seraient en dehors des nouvelles dates.',
            ]);
        }

        $campaign->update($data);

        return response()->json($this->present($campaign->loadCount('slots')));
    }

    /**
     * Supprime une campagne. Ses créneaux restent, sans campagne (campaign_id → null).
     */
    public function destroy(Request $request, Campaign $campaign): Response
    {
        $center = $this->centerOf($request);
        abort_unless($campaign->center_id === $center->id, 403, 'Cette campagne appartient à un autre centre.');

        $campaign->delete();

        return response()->noContent();
    }

    /**
     * Centre du responsable connecté (403 s'il n'est rattaché à aucun centre).
     */
    private function centerOf(Request $request): Center
    {
        $center = $request->user()->center;
        abort_unless($center !== null, 403, "Votre compte n'est rattaché à aucun centre.");

        return $center;
    }

    /**
     * Règles communes à la création et à la modification.
     *
     * @return array<string, mixed>
     */
    private function validateCampaign(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'location' => ['required', 'string', 'max:200'],
            'starts_on' => ['required', 'date', 'after_or_equal:today'],
            'ends_on' => ['required', 'date', 'after_or_equal:starts_on'],
        ]);
    }

    /**
     * Même format que la liste publique, avec le nombre de créneaux.
     *
     * @return array<string, mixed>
     */
    private function present(Campaign $campaign): array
    {
        return [
            'id' => $campaign->id,
            'title' => $campaign->title,
            'location' => $campaign->location,
            'starts_on' => $campaign->starts_on->toDateString(),
            'ends_on' => $campaign->ends_on->toDateString(),
            'slots_count' => $campaign->slots_count ?? 0,
        ];
    }
}
