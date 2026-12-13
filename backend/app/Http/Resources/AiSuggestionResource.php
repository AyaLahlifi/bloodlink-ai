<?php

namespace App\Http\Resources;

use App\Enums\AiSuggestionType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Suggestion de l'IA à valider ou rejeter par le responsable (US11, et US8 pour les messages d'alerte).
 */
class AiSuggestionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'blood_group' => $this->demandForecast?->blood_group ?? $this->bloodRequest?->blood_group,
            'alert_text' => $this->alert_text,
            'proposed_actions' => $this->proposed_actions ?? [],
            'priority' => $this->priority,
            // Risque de pénurie : valeurs pour pré-remplir « Publier un besoin » (null pour un message d'alerte US8)
            'suggested_need' => $this->type === AiSuggestionType::ShortageRisk && $this->suggested_quantity !== null
                ? [
                    'blood_group' => $this->demandForecast?->blood_group,
                    'quantity' => $this->suggested_quantity,
                    'urgency' => $this->suggested_urgency,
                ]
                : null,
            // Demande publiée à partir de cette suggestion, ou null
            'blood_request_id' => $this->blood_request_id,
            'status' => $this->status,
            'reviewed_by' => $this->reviewed_by,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}