<?php

namespace Database\Factories;

use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\Urgency;
use App\Models\BloodRequest;
use App\Models\Center;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<BloodRequest>
 */
class BloodRequestFactory extends Factory
{
    /**
     * Par défaut : une demande ouverte O+ à Casablanca, sous 24 h.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'center_id' => Center::factory(),
            'created_by' => null,
            'blood_group' => BloodGroup::OPositive,
            'quantity' => 5,
            'urgency' => Urgency::Hours24,
            'city' => 'Casablanca',
            'message' => null,
            'status' => BloodRequestStatus::Open,
            'requested_at' => now(),
            'deadline_at' => now()->addHours(24),
            'notified_count' => 0,
        ];
    }

    /**
     * Demande clôturée (historique).
     */
    public function fulfilled(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => BloodRequestStatus::Fulfilled,
        ]);
    }
}
