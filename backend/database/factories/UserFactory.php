<?php

namespace Database\Factories;

use App\Enums\Role;
use App\Models\Center;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Par défaut : un donneur (sans profil ; ajouter DonorProfile::factory() si besoin).
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            'role' => Role::Donor,
            'phone' => '06'.fake()->numerify('########'),
            'city' => 'Casablanca',
            'center_id' => null,
        ];
    }

    /**
     * Responsable d'un centre.
     */
    public function manager(?Center $center = null): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => Role::Manager,
            'center_id' => $center?->id ?? Center::factory(),
        ]);
    }

    /**
     * Personnel médical d'un centre.
     */
    public function medicalStaff(?Center $center = null): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => Role::MedicalStaff,
            'center_id' => $center?->id ?? Center::factory(),
        ]);
    }

    /**
     * Administrateur de la plateforme.
     */
    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => Role::Admin,
        ]);
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }
}
