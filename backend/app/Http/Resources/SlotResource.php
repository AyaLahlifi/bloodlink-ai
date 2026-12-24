<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Créneau de don (US6). remaining = places encore libres
 * (calculé avec withCount('activeAppointments') dans la requête).
 */
class SlotResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'starts_at' => $this->starts_at,
            'ends_at' => $this->ends_at,
            'capacity' => $this->capacity,
            'remaining' => $this->when(
                isset($this->active_appointments_count),
                fn () => max(0, $this->capacity - $this->active_appointments_count),
            ),
            'center' => $this->whenLoaded('center', fn () => $this->center->only(['id', 'name', 'city', 'address'])),
            'campaign' => $this->whenLoaded('campaign', fn () => $this->campaign?->only(['id', 'title', 'location'])),
        ];
    }
}