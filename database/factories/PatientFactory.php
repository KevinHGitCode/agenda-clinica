<?php

namespace Database\Factories;

use App\Models\Patient;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Patient> */
class PatientFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'document_type' => 'CC',
            'document_number' => fake()->unique()->numerify('000######'),
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'birth_date' => fake()->date(max: '-5 years'),
            'phone' => fake()->numerify('300#######'),
            'email' => fake()->unique()->safeEmail(),
        ];
    }
}
