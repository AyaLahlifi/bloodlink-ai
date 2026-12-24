<?php

namespace Database\Factories;

use App\Enums\BloodGroup;
use App\Enums\Sex;
use App\Models\DonorProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DonorProfile>
 */
class DonorProfileFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'blood_group' => BloodGroup::OPositive,
            'sex' => Sex::Male,
            'birth_date' => now()->subYears(30)->toDateString(),
            'availability' => null,
            'alerts_enabled' => true,
        ];
    }
}
