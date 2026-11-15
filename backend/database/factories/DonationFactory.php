<?php

namespace Database\Factories;

use App\Enums\BloodGroup;
use App\Enums\DonationStatus;
use App\Models\Center;
use App\Models\Donation;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Donation>
 */
class DonationFactory extends Factory
{
    /**
     * Par défaut : un don validé il y a 4 mois.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'center_id' => Center::factory(),
            'appointment_id' => null,
            'validated_by' => null,
            'blood_group' => BloodGroup::OPositive,
            'volume_ml' => 450,
            'status' => DonationStatus::Validated,
            'donated_at' => now()->subMonths(4)->toDateString(),
        ];
    }
}
