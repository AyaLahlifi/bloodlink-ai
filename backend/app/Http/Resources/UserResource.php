<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Format JSON d'un utilisateur envoyé à React (jamais le mot de passe).
 *
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'city' => $this->city,
            'role' => $this->role,
            'center_id' => $this->center_id,
            'center' => $this->whenLoaded('center', fn () => $this->center?->only(['id', 'name', 'city'])),
            'donor_profile' => $this->whenLoaded('donorProfile', fn () => $this->donorProfile ? [
                'blood_group' => $this->donorProfile->blood_group,
                'sex' => $this->donorProfile->sex,
                'birth_date' => $this->donorProfile->birth_date->toDateString(),
                'availability' => $this->donorProfile->availability,
                'alerts_enabled' => $this->donorProfile->alerts_enabled,
            ] : null),
            'created_at' => $this->created_at,
        ];
    }
}
