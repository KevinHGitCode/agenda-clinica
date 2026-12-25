<?php

namespace Database\Factories;

use App\Models\Service;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Service> */
class ServiceFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name' => 'Servicio '.fake()->unique()->word(),
            'duration_minutes' => fake()->randomElement([15, 30, 60]),
        ];
    }
}
