<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Notification de la cloche du donneur (US5).
 * blood_request est rempli pour une alerte de besoin (US12), appointment pour un rendez-vous (US6).
 */
class NotificationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'message' => $this->message,
            'blood_request' => $this->whenLoaded('bloodRequest', fn () => $this->bloodRequest
                ? new BloodRequestResource($this->bloodRequest)
                : null),
            'appointment' => $this->whenLoaded('appointment', fn () => $this->appointment
                ? $this->appointment->only(['id', 'status', 'reserved_at'])
                : null),
            'read_at' => $this->read_at,
            'created_at' => $this->created_at,
        ];
    }
}