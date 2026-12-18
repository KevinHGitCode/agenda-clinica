<?php

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\Site;
use App\Models\TimeBlock;
use App\Models\User;

beforeEach(function () {
    // 2027-01-04 es lunes; "ahora" son las 07:00 en Bogotá.
    $this->travelTo('2027-01-04 12:00:00');

    $this->site = Site::factory()->create();
    $this->doctor = Doctor::factory()->create();
    $this->service = Service::factory()->create(['duration_minutes' => 30]);
    $this->doctor->services()->attach($this->service);
    $this->doctor->workSchedules()->create(['site_id' => $this->site->id, 'weekday' => 1, 'start_time' => '08:00', 'end_time' => '12:00']);

    $this->data = [
        'patient_id' => Patient::factory()->create()->id,
        'doctor_id' => $this->doctor->id,
        'service_id' => $this->service->id,
        'site_id' => $this->site->id,
        'date' => '2027-01-04',
        'time' => '09:00',
    ];
    $this->reception = User::factory()->create();
});

test('reception books with the right duration and stores UTC', function () {
    $this->actingAs($this->reception);

    $this->post(route('agenda.store'), $this->data)->assertSessionHasNoErrors();
    $first = Appointment::sole();
    expect($first->starts_at->toDateTimeString())->toBe('2027-01-04 14:00:00')
        ->and($first->ends_at->toDateTimeString())->toBe('2027-01-04 14:30:00')
        ->and($first->created_by)->toBe($this->reception->id);

    // Justo después sí cabe; la duración propia del médico y la pedida mandan.
    $this->doctor->services()->updateExistingPivot($this->service->id, ['duration_minutes' => 45]);
    $this->post(route('agenda.store'), [...$this->data, 'time' => '09:30'])->assertSessionHasNoErrors();
    $this->post(route('agenda.store'), [...$this->data, 'time' => '10:15', 'duration_minutes' => 20])->assertSessionHasNoErrors();

    expect(Appointment::orderBy('id')->get()->map(fn ($a) => (int) $a->starts_at->diffInMinutes($a->ends_at))->all())->toBe([30, 45, 20]);
});

test('clashes, off hours, blocks and past dates are rejected', function (array $change, string $field) {
    $this->actingAs($this->reception);
    $this->post(route('agenda.store'), $this->data);
    TimeBlock::create(['starts_at' => '2027-01-04 16:00', 'ends_at' => '2027-01-04 17:00', 'reason' => 'Reunión']);

    $this->post(route('agenda.store'), [...$this->data, ...$change])->assertSessionHasErrors($field);
    $this->assertDatabaseCount('appointments', 1);
})->with([
    'overlapping' => [['time' => '09:15'], 'time'],
    'before opening' => [['time' => '07:45'], 'time'],
    'past closing' => [['time' => '11:45'], 'time'],
    'blocked' => [['time' => '11:00'], 'time'],
    'day without schedule' => [['date' => '2027-01-05'], 'time'],
    'past date' => [['date' => '2026-12-28'], 'date'],
]);

test('hours that already passed cannot be booked', function () {
    $this->travelTo('2027-01-04 15:20:00'); // 10:20 en la clínica
    $this->actingAs($this->reception);

    $this->post(route('agenda.store'), [...$this->data, 'time' => '10:00'])->assertSessionHasErrors('time');
    expect($this->getJson(route('agenda.slots', ['doctor_id' => $this->doctor->id, 'site_id' => $this->site->id, 'date' => '2027-01-04', 'duration' => 30]))->json())
        ->toContain('10:15')->not->toContain('08:00', '10:00');
    $this->post(route('agenda.store'), [...$this->data, 'time' => '10:15'])->assertSessionHasNoErrors();
});

test('an attended appointment cannot become a no show', function () {
    $this->actingAs($this->reception);
    $this->post(route('agenda.store'), $this->data);
    $appointment = Appointment::sole();
    $appointment->update(['status' => AppointmentStatus::Attended]);
    $this->travelTo('2027-01-04 15:00:00');

    $this->patch(route('agenda.status', $appointment), ['status' => 'no_show'])->assertSessionHasErrors('status');
    expect($appointment->refresh()->status)->toBe(AppointmentStatus::Attended);
});

test('a doctor must offer the service and be active', function () {
    $this->actingAs($this->reception);

    $this->post(route('agenda.store'), [...$this->data, 'service_id' => Service::factory()->create()->id])->assertSessionHasErrors('doctor_id');
    $this->doctor->user->forceFill(['active' => false])->save();
    $this->post(route('agenda.store'), $this->data)->assertSessionHasErrors('doctor_id');
});

test('rescheduling ignores the appointment itself and cancelling frees the hour', function () {
    $this->actingAs($this->reception);
    $this->post(route('agenda.store'), $this->data);
    $appointment = Appointment::sole();
    $change = collect($this->data)->except('patient_id')->merge(['time' => '09:15'])->all();

    $this->put(route('agenda.update', $appointment), $change)->assertSessionHasNoErrors();
    expect($appointment->refresh()->starts_at->format('H:i'))->toBe('14:15');

    $slots = fn () => $this->getJson(route('agenda.slots', ['doctor_id' => $this->doctor->id, 'site_id' => $this->site->id, 'date' => '2027-01-04', 'duration' => 30]))->json();
    expect($slots())->toContain('08:00', '09:45')->not->toContain('09:00', '09:30', '11:45');

    $this->patch(route('agenda.status', $appointment), ['status' => 'cancelled'])->assertSessionHasErrors('cancel_reason');
    $this->patch(route('agenda.status', $appointment), ['status' => 'cancelled', 'cancel_reason' => 'No puede'])->assertSessionHasNoErrors();
    expect($slots())->toContain('09:00', '09:30');
    $this->patch(route('agenda.status', $appointment), ['status' => 'confirmed'])->assertSessionHasErrors('status');
});

test('a doctor can only mark attendance of their own appointments', function () {
    $this->actingAs($this->reception);
    $this->post(route('agenda.store'), $this->data);
    $mine = Appointment::sole();
    $other = Appointment::factory()->create(['site_id' => $this->site->id, 'starts_at' => '2027-01-04 13:00', 'ends_at' => '2027-01-04 13:30']);
    $this->actingAs($this->doctor->user);

    $this->post(route('agenda.store'), [...$this->data, 'time' => '10:00'])->assertForbidden();
    $this->getJson(route('agenda.patients'))->assertForbidden();

    $this->patch(route('agenda.status', $mine), ['status' => 'attended'])->assertSessionHasErrors('status');
    $this->travelTo('2027-01-04 15:00:00');
    $this->patch(route('agenda.status', $mine), ['status' => 'cancelled', 'cancel_reason' => 'x'])->assertForbidden();
    $this->patch(route('agenda.status', $other), ['status' => 'attended'])->assertForbidden();
    $this->patch(route('agenda.status', $mine), ['status' => 'attended'])->assertSessionHasNoErrors();

    expect($mine->refresh()->status)->toBe(AppointmentStatus::Attended);
});
