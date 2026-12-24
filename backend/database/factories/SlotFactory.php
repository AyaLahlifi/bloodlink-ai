<?php

namespace Database\Factories;

use App\Models\Center;
use App\Models\Slot;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Slot>
 */
class SlotFactory extends Factory
{
    /**
     * Par défaut : un créneau de 30 minutes demain matin, 4 places.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $startsAt = now()->addDay()->setTime(9, 30);

        return [
            'center_id' => Center::factory(),
            'campaign_id' => null,
            'starts_at' => $startsAt,
            'ends_at' => $startsAt->copy()->addMinutes(30),
            'capacity' => 4,
        ];
    }
}
