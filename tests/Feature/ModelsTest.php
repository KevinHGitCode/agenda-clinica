<?php

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\Site;
use App\Models\User;

test('models relate to each other and cast their enums', function () {
    $site = Site::create(['name' => 'Centro']);
    $user = User::factory()->create();
    $user->forceFill(['role' => Role::Doctor, 'site_id' => $site->id])->save();
    $doctor = Doctor::create(['user_id' => $user->id, 'specialty' => 'Medicina general']);
    $service = Service::create(['name' => 'Consulta', 'duration_minutes' => 30]);
    $doctor->services()->attach($service, ['duration_minutes' => 20]);
    $patient = Patient::create(['document_type' => 'CC', 'document_number' => '000000001', 'first_name' => 'Ana', 'last_name' => 'Ruiz']);

    $appointment = new Appointment([
        'patient_id' => $patient->id, 'doctor_id' => $doctor->id, 'service_id' => $service->id,
        'site_id' => $site->id, 'starts_at' => '2026-12-18 13:00', 'ends_at' => '2026-12-18 13:20',
    ]);
    $appointment->creator()->associate($user)->save();
    $note = $appointment->clinicalNotes()->make(['body' => 'Nota ficticia']);
    $note->doctor()->associate($doctor)->save();
    $appointment->reminders()->create(['channel' => 'email', 'scheduled_for' => '2026-12-17 13:00']);
    $patient->delete();

    $appointment = $appointment->fresh();
    expect($user->fresh()->role)->toBe(Role::Doctor)
        ->and($user->doctor->is($doctor))->toBeTrue()
        ->and($user->site->is($site))->toBeTrue()
        ->and($doctor->services->first()->pivot->duration_minutes)->toBe(20)
        ->and($appointment->status)->toBe(AppointmentStatus::Scheduled)
        ->and($appointment->patient->is($patient))->toBeTrue()
        ->and($appointment->creator->is($user))->toBeTrue()
        ->and($appointment->clinicalNotes)->toHaveCount(1)
        ->and($appointment->reminders)->toHaveCount(1)
        ->and($site->appointments)->toHaveCount(1);
});

test('role and site cannot be mass assigned', function () {
    $user = User::factory()->create();

    $user->fill(['role' => 'admin', 'site_id' => 1, 'active' => false]);

    expect($user->isDirty(['role', 'site_id', 'active']))->toBeFalse();
});
