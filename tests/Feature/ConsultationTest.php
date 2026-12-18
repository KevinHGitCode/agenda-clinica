<?php

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\ClinicalNote;
use App\Models\User;

beforeEach(function () {
    // 10:00 en Bogotá; la cita es a las 11:00.
    $this->travelTo('2027-01-06 15:00:00');
    $this->appointment = Appointment::factory()->create(['starts_at' => '2027-01-06 16:00', 'ends_at' => '2027-01-06 16:30']);
    $this->doctor = $this->appointment->doctor->user;
    $this->reception = User::factory()->create();
});

test('the doctor attends a patient only once they can be seen', function () {
    $finish = route('consultations.finish', $this->appointment);

    $this->actingAs($this->doctor)->post($finish, ['body' => 'x'])->assertSessionHasErrors('body');

    // Recepción confirma la llegada: ya se puede atender aunque falte para la hora.
    $this->actingAs($this->reception)->patch(route('agenda.status', $this->appointment), ['status' => 'arrived'])->assertSessionHasNoErrors();
    $this->actingAs($this->doctor)->post($finish, ['body' => 'Todo bien'])->assertSessionHasNoErrors();

    expect($this->appointment->refresh()->status)->toBe(AppointmentStatus::Attended)
        ->and(ClinicalNote::sole()->getAttribute('body'))->toBe('Todo bien');

    // Repetir no duplica la nota.
    $this->post($finish, ['body' => 'Otra'])->assertSessionHasErrors('body');
    $this->assertDatabaseCount('clinical_notes', 1);
});

test('only the treating doctor uses the consultation module', function () {
    Appointment::factory()->create(['starts_at' => '2027-01-06 13:00', 'ends_at' => '2027-01-06 13:30']);

    $this->actingAs($this->doctor)->get(route('consultations.index', ['appointment' => $this->appointment->id]))
        ->assertInertia(fn ($page) => $page->has('appointments', 1)->where('current.id', $this->appointment->id));

    foreach ([$this->reception, User::factory()->admin()->create()] as $user) {
        $this->actingAs($user)->get(route('consultations.index'))->assertForbidden();
        $this->post(route('consultations.finish', $this->appointment))->assertForbidden();
    }

    $this->actingAs(Appointment::factory()->create()->doctor->user)
        ->post(route('consultations.finish', $this->appointment))->assertForbidden();
});

test('doctors land on their queue and have no agenda', function () {
    $this->actingAs($this->doctor);

    $this->get(route('dashboard'))->assertRedirect(route('consultations.index'));
    $this->get(route('agenda.index'))->assertForbidden();
});

test('arrival is only confirmed on the day of the appointment', function () {
    $this->appointment->update(['starts_at' => '2027-01-08 16:00', 'ends_at' => '2027-01-08 16:30']);

    $this->actingAs($this->reception)->patch(route('agenda.status', $this->appointment), ['status' => 'arrived'])
        ->assertSessionHasErrors('status');
});
