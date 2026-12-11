<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SlotResource;
use App\Models\Campaign;
use App\Models\Center;
use App\Models\Slot;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Créneaux de rendez-vous gérés par le responsable, pour SON centre (T3, US6).
 */
class CenterSlotController extends Controller
{
    /**
     * Créneaux à venir du centre, avec le nombre de places restantes.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $center = $this->centerOf($request);

        $slots = Slot::with('campaign')
            ->withCount('activeAppointments')
            ->where('center_id', $center->id)
            ->where('starts_at', '>', now())
            ->orderBy('starts_at')
            ->get();

        return SlotResource::collection($slots);
    }

    /**
     * Crée un créneau. Le centre vient du compte connecté, jamais de la requête.
     */
    public function store(Request $request): JsonResponse
    {
        $center = $this->centerOf($request);
        $data = $this->validateSlot($request, $center);

        $slot = Slot::create($data + ['center_id' => $center->id]);

        return (new SlotResource($slot->load('campaign')->loadCount('activeAppointments')))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Modifie un créneau du centre. La capacité ne peut pas descendre sous le nombre de RDV déjà pris.
     */
    public function update(Request $request, Slot $slot): SlotResource
    {
        $center = $this->centerOf($request);
        abort_unless($slot->center_id === $center->id, 403, 'Ce créneau appartient à un autre centre.');

        $data = $this->validateSlot($request, $center);

        $taken = $slot->activeAppointments()->count();
        if ($data['capacity'] < $taken) {
            throw ValidationException::withMessages([
                'capacity' => "Ce créneau a déjà {$taken} rendez-vous : la capacité ne peut pas être plus petite.",
            ]);
        }

        $slot->update($data);

        return new SlotResource($slot->load('campaign')->loadCount('activeAppointments'));
    }

    /**
     * Supprime un créneau, seulement s'il n'a aucun rendez-vous actif.
     */
    public function destroy(Request $request, Slot $slot): Response
    {
        $center = $this->centerOf($request);
        abort_unless($slot->center_id === $center->id, 403, 'Ce créneau appartient à un autre centre.');

        if ($slot->activeAppointments()->exists()) {
            throw ValidationException::withMessages([
                'slot' => 'Ce créneau a des rendez-vous : annulez-les avant de le supprimer.',
            ]);
        }

        $slot->delete();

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
    private function validateSlot(Request $request, Center $center): array
    {
        $data = $request->validate([
            'starts_at' => ['required', 'date', 'after:now'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'capacity' => ['required', 'integer', 'min:1', 'max:50'],
            // La campagne doit exister ET appartenir au même centre.
            'campaign_id' => ['nullable', 'integer', Rule::exists('campaigns', 'id')->where('center_id', $center->id)],
        ]);

        $start = Carbon::parse($data['starts_at']);
        $end = Carbon::parse($data['ends_at']);

        if (! $start->isSameDay($end)) {
            throw ValidationException::withMessages([
                'ends_at' => 'Le créneau doit commencer et finir le même jour.',
            ]);
        }

        if (! empty($data['campaign_id'])) {
            $campaign = Campaign::find($data['campaign_id']);
            $day = $start->toDateString();

            if ($day < $campaign->starts_on->toDateString() || $day > $campaign->ends_on->toDateString()) {
                throw ValidationException::withMessages([
                    'campaign_id' => 'Le créneau doit être pendant les dates de la campagne.',
                ]);
            }
        }

        return $data;
    }
}
