<?php

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\User;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('the summary counts today and each role sees its own appointments', function () {
    // Miércoles, 10:00 en Bogotá.
    $this->travelTo('2027-01-06 15:00:00');
    $mine = Appointment::factory()->create(['starts_at' => '2027-01-06 16:00', 'ends_at' => '2027-01-06 16:30']);
    Appointment::factory()->create(['starts_at' => '2027-01-06 13:00', 'ends_at' => '2027-01-06 13:30', 'status' => AppointmentStatus::Attended]);
    Appointment::factory()->create(['starts_at' => '2027-01-04 13:00', 'ends_at' => '2027-01-04 13:30', 'status' => AppointmentStatus::NoShow]);
    Appointment::factory()->create(['starts_at' => '2027-01-06 17:00', 'ends_at' => '2027-01-06 17:30', 'status' => AppointmentStatus::Cancelled]);

    $this->actingAs(User::factory()->admin()->create())->get(route('dashboard'))->assertInertia(fn ($page) => $page
        ->where('stats', ['today' => 2, 'unconfirmed' => 1, 'attended' => 1, 'noShows' => 1])
        ->where('nextId', $mine->id)
        ->where('appointments.1.time', '11:00'));

    $this->actingAs($mine->doctor->user)->get(route('dashboard'))->assertInertia(fn ($page) => $page
        ->has('appointments', 1)->where('stats.noShows', 0));
});
