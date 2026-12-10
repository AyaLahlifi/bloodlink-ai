<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Un don de sang (US10). Utilisé par l'historique du donneur et par l'enregistrement du don au centre.
 */
class DonationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'blood_group' => $this->blood_group,
            'volume_ml' => $this->volume_ml,
            'status' => $this->status,
            'donated_at' => $this->donated_at->toDateString(),
            'appointment_id' => $this->appointment_id,
            'center' => $this->whenLoaded('center', fn () => $this->center->only(['id', 'name', 'city'])),
        ];
    }
}