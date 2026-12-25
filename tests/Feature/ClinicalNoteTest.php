<?php

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\ClinicalNote;
use App\Models\User;

beforeEach(function () {
    $this->appointment = Appointment::factory()->create(['starts_at' => now()->subHour(), 'ends_at' => now()->subMinutes(30)]);
    $this->doctor = $this->appointment->doctor->user;
});

test('the treating doctor writes a note and is the only one who reads it', function () {
    $this->actingAs($this->doctor)->post(route('agenda.notes.store', $this->appointment), ['body' => 'Control en un mes'])
        ->assertSessionHasNoErrors();
    expect(ClinicalNote::sole()->doctor_id)->toBe($this->appointment->doctor_id);

    $page = route('patients.show', $this->appointment->patient_id);
    $this->get($page)->assertInertia(fn ($p) => $p->where('visits.0.notes.0.body', 'Control en un mes'));

    foreach ([User::factory()->admin()->create(), User::factory()->create()] as $user) {
        $this->actingAs($user)->get($page)->assertInertia(fn ($p) => $p->where('visits', null))->assertDontSee('Control en un mes');
    }

    // Otro médico que también atiende al paciente no ve notas ajenas.
    $other = Appointment::factory()->create(['patient_id' => $this->appointment->patient_id, 'starts_at' => now()->subDay(), 'ends_at' => now()->subDay()->addHour()]);
    $this->actingAs($other->doctor->user)->get($page)
        ->assertInertia(fn ($p) => $p->has('visits', 1)->has('visits.0.notes', 0))->assertDontSee('Control en un mes');
});

test('nobody else can write notes', function (Closure $user) {
    $this->actingAs($user())->post(route('agenda.notes.store', $this->appointment), ['body' => 'x'])->assertForbidden();
    $this->assertDatabaseCount('clinical_notes', 0);
})->with([
    'admin' => [fn () => User::factory()->admin()->create()],
    'reception' => [fn () => User::factory()->create()],
    'another doctor' => [fn () => Appointment::factory()->create()->doctor->user],
]);

test('future or cancelled appointments cannot be annotated', function (array $change) {
    $this->appointment->update($change);

    $this->actingAs($this->doctor)->post(route('agenda.notes.store', $this->appointment), ['body' => 'x'])->assertSessionHasErrors('body');
    $this->assertDatabaseCount('clinical_notes', 0);
})->with([
    'future' => [fn () => ['starts_at' => now()->addDay()]],
    'cancelled' => [['status' => AppointmentStatus::Cancelled]],
]);
