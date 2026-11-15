<?php

namespace Database\Factories;

use App\Models\Center;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Center>
 */
class CenterFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => 'Centre de transfusion '.fake()->unique()->numerify('###'),
            'city' => 'Casablanca',
            'address' => fake()->streetAddress(),
        ];
    }
}
