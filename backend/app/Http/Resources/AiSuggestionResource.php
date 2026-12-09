<?php

namespace App\Http\Resources;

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
            'status' => $this->status,
            'reviewed_by' => $this->reviewed_by,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}