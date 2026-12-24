<?php

namespace App\Http\Resources;

use App\Models\BloodRequest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Format JSON d'une demande de sang (un « besoin ») envoyé à React.
 *
 * @mixin BloodRequest
 */
class BloodRequestResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'blood_group' => $this->blood_group,
            'quantity' => $this->quantity,
            'urgency' => $this->urgency,
            'city' => $this->city,
            'message' => $this->message,
            'status' => $this->status,
            'requested_at' => $this->requested_at,
            'deadline_at' => $this->deadline_at,
            'notified_count' => $this->notified_count,
            // N3 : réservations reçues (RDV non annulés liés à la demande). Présent dans /needs, POST et PATCH /needs
            'bookings_count' => $this->whenCounted('bookings'),
            'center' => $this->whenLoaded('center', fn () => $this->center->only(['id', 'name', 'city'])),
        ];
    }
}
