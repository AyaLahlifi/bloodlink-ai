<?php

namespace App\Http\Resources;
use App\Enums\AppointmentStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Rendez-vous vu par le centre (responsable, personnel médical) : US7.
 * Seulement ce qu'il faut pour accueillir le donneur : nom, téléphone, groupe sanguin.
 */
class CenterAppointmentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'starts_at' => $this->slot->starts_at,
            'ends_at' => $this->slot->ends_at,
            'donor' => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'phone' => $this->user->phone,
                'blood_group' => $this->user->donorProfile?->blood_group,
            ],
            'blood_request' => $this->bloodRequest?->only(['id', 'blood_group', 'urgency']),
                        // US10 : le bouton « Enregistrer le don » s'affiche le jour du RDV (ou après), s'il n'est ni annulé ni honoré
            'can_record_donation' => in_array($this->status, [AppointmentStatus::Pending, AppointmentStatus::Confirmed], true)
                && ! $this->slot->starts_at->isAfter(today()->endOfDay()),
        ];
    }
}