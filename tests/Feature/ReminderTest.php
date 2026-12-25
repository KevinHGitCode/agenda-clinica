<?php

use App\Enums\AppointmentStatus;
use App\Enums\ReminderStatus;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Reminder;
use App\Models\User;

function asToken(User $user, array $abilities = ['reminders']): array
{
    return ['Authorization' => 'Bearer '.$user->createToken('n8n', $abilities)->plainTextToken];
}

function appointmentIn(int $hours, array $attributes = []): Appointment
{
    return Appointment::factory()->create(['starts_at' => now()->addHours($hours), 'ends_at' => now()->addHours($hours + 1), ...$attributes]);
}

test('only an active administrator token with the right ability gets in', function () {
    $this->getJson(route('api.reminders.index'))->assertUnauthorized();

    foreach ([
        asToken(User::factory()->create()),
        asToken(User::factory()->admin()->create(), ['otra']),
        asToken(User::factory()->admin()->create(['active' => false])),
    ] as $headers) {
        $this->app['auth']->forgetGuards();
        $this->getJson(route('api.reminders.index'), $headers)->assertForbidden();
    }
});

test('it lists due reminders once and stops after they are reported', function () {
    $headers = asToken(User::factory()->admin()->create());
    $due = appointmentIn(5);
    appointmentIn(30);
    appointmentIn(-2);
    appointmentIn(5, ['status' => AppointmentStatus::Cancelled]);
    appointmentIn(5, ['patient_id' => Patient::factory()->create(['email' => null])->id]);

    $this->getJson(route('api.reminders.index'), $headers)->assertOk()->assertJsonCount(1)
        ->assertJsonPath('0.to', $due->patient->email);
    $this->getJson(route('api.reminders.index'), $headers)->assertJsonCount(1);
    $reminder = Reminder::sole();

    // El texto sale en español y en hora de la clínica.
    $when = $due->starts_at->setTimezone('America/Bogota')->settings(['locale' => 'es']);
    expect($this->getJson(route('api.reminders.index'), $headers)->json('0.message'))
        ->toContain($when->isoFormat('dddd'), $when->format('H:i'));

    $this->patchJson(route('api.reminders.update', $reminder), ['status' => 'sent'], $headers)->assertNoContent();
    $this->patchJson(route('api.reminders.update', $reminder), ['status' => 'failed'], $headers)->assertNoContent();
    expect($reminder->refresh()->getAttribute('status'))->toBe(ReminderStatus::Sent);
    $this->getJson(route('api.reminders.index'), $headers)->assertJsonCount(0);

    // Reprogramada: corresponde un aviso nuevo.
    $due->update(['starts_at' => now()->addHours(8), 'ends_at' => now()->addHours(9)]);
    $this->getJson(route('api.reminders.index'), $headers)->assertJsonCount(1);
});
