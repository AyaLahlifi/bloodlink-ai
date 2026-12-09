<?php

namespace App\Http\Controllers\Api;

use App\Enums\AiSuggestionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AiSuggestionResource;
use App\Models\AiSuggestion;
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
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::enum(AiSuggestionStatus::class)],
        ]);

        $suggestions = AiSuggestion::where('center_id', $request->user()->center_id)
            ->where('status', $data['status'] ?? AiSuggestionStatus::Pending->value)
            ->with(['demandForecast', 'bloodRequest'])
            ->latest()
            ->get();

        return AiSuggestionResource::collection($suggestions);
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