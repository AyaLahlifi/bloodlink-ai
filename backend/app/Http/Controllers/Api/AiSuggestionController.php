<?php

namespace App\Http\Controllers\Api;

use App\Enums\AiSuggestionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AiSuggestionResource;
use App\Models\AiSuggestion;
use App\Enums\AiSuggestionType;
use App\Enums\BloodGroup;
use App\Enums\Urgency;
use App\Services\AiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;


/**
 * Suggestions de l'IA : le responsable garde toujours la décision finale (valider ou rejeter).
 */
class AiSuggestionController extends Controller
{
    /**
     * ?status=en_attente (défaut) | validee | rejetee → suggestions du centre, les plus récentes d'abord.
     */
    /**
     * ?status=en_attente (défaut) | validee | rejetee, ?type=risque_penurie | message_alerte (facultatif)
     * → suggestions du centre, les plus récentes d'abord.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::enum(AiSuggestionStatus::class)],
            'type' => ['sometimes', Rule::enum(AiSuggestionType::class)],
        ]);

        $suggestions = AiSuggestion::where('center_id', $request->user()->center_id)
            ->where('status', $data['status'] ?? AiSuggestionStatus::Pending->value)
            ->when($data['type'] ?? null, fn ($query, $type) => $query->where('type', $type))
            ->with(['demandForecast', 'bloodRequest'])
            ->latest()
            ->get();

        return AiSuggestionResource::collection($suggestions);
    }


        /**
     * US8 : « Générer un message avec l'IA » depuis le formulaire de demande urgente.
     * { blood_group, quantity, urgency, city? } → 201 + suggestion « message_alerte » en attente, et fallback
     * (true si c'est le texte modèle de repli). Le responsable la relit, puis la valide ou la rejette.
     */
    public function store(Request $request, AiService $ai): JsonResponse
    {
        $center = $request->user()->center;
        abort_unless($center !== null, 403, "Votre compte n'est rattaché à aucun centre.");

        // Mêmes règles que POST /needs : le message proposé correspond à la demande que l'on va publier
        $data = $request->validate([
            'blood_group' => ['required', Rule::enum(BloodGroup::class)],
            'quantity' => ['required', 'integer', 'min:1', 'max:1000'],
            'urgency' => ['required', Rule::enum(Urgency::class)],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
        ]);
        $group = BloodGroup::from($data['blood_group']);
        $urgency = Urgency::from($data['urgency']);

        $draft = $ai->draftAlert($group, (int) $data['quantity'], $urgency, $data['city'] ?? $center->city);

        $suggestion = AiSuggestion::create([
            'center_id' => $center->id,
            'type' => AiSuggestionType::AlertMessage,
            'alert_text' => $draft['alert_text'],
            'proposed_actions' => $draft['proposed_actions'],
            'priority' => $urgency === Urgency::Hours24 ? 'haute' : 'moyenne',
            'status' => AiSuggestionStatus::Pending,
        ]);

        return response()->json([
            ...(new AiSuggestionResource($suggestion))->resolve($request),
            'blood_group' => $group, // pas encore de demande liée : on renvoie le groupe envoyé
            'fallback' => $draft['fallback'],
        ], 201);
    }

    /**
     * { status: "validee" | "rejetee", alert_text? } : le responsable peut corriger le texte en validant.
     */
    public function update(Request $request, AiSuggestion $aiSuggestion): AiSuggestionResource
    {
        abort_unless($aiSuggestion->center_id === $request->user()->center_id, 404);

        $data = $request->validate([
            'status' => ['required', Rule::in([AiSuggestionStatus::Validated->value, AiSuggestionStatus::Rejected->value])],
            'alert_text' => ['sometimes', 'string', 'max:1000'],
        ]);

        if ($aiSuggestion->status !== AiSuggestionStatus::Pending) {
            throw ValidationException::withMessages(['status' => ['Cette suggestion a déjà été traitée.']]);
        }

        $aiSuggestion->update($data + ['reviewed_by' => $request->user()->id]);

        return new AiSuggestionResource($aiSuggestion->load(['demandForecast', 'bloodRequest']));
    }
}