<?php

namespace Database\Factories;

use App\Enums\BloodGroup;
use App\Models\Center;
use App\Models\Stock;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Stock>
 */
class StockFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'center_id' => Center::factory(),
            'blood_group' => BloodGroup::OPositive,
            'quantity' => 20,
            'threshold' => 10,
        ];
    }
}
