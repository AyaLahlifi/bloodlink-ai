<?php

namespace App\Http\Resources;

use App\Enums\AppointmentStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Rendez-vous d'un donneur (US6).
 * can_cancel indique au front s'il faut afficher le bouton « Annuler ».
 */
class AppointmentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'reserved_at' => $this->reserved_at,
            'can_cancel' => $this->canBeCancelled(),
            'slot' => $this->whenLoaded('slot', fn () => new SlotResource($this->slot)),
            'blood_request' => $this->whenLoaded('bloodRequest', fn () => $this->bloodRequest?->only(['id', 'blood_group', 'urgency', 'deadline_at'])),
        ];
    }

    private function canBeCancelled(): bool
    {
        return in_array($this->status, [AppointmentStatus::Pending, AppointmentStatus::Confirmed], true)
            && $this->slot->starts_at->isFuture();
    }
}