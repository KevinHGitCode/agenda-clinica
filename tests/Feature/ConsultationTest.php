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

test('time running out never marks a no show by itself', function () {
    $this->travelTo('2027-01-07 15:00:00');

    $this->actingAs($this->doctor)->get(route('consultations.index', ['date' => '2027-01-06']))
        ->assertInertia(fn ($page) => $page->where('appointments.0.status', 'scheduled'));
    expect($this->appointment->refresh()->status)->toBe(AppointmentStatus::Scheduled);
});

test('the attention view shows only the own notes', function () {
    $patient = $this->appointment->patient_id;
    $past = ['patient_id' => $patient, 'status' => AppointmentStatus::Attended, 'starts_at' => '2027-01-04 15:00', 'ends_at' => '2027-01-04 15:30'];
    $own = Appointment::factory()->create([...$past, 'doctor_id' => $this->appointment->doctor_id]);
    $foreign = Appointment::factory()->create([...$past, 'starts_at' => '2027-01-03 15:00', 'ends_at' => '2027-01-03 15:30']);
    foreach ([[$own, 'mía'], [$foreign, 'ajena']] as [$visit, $body]) {
        $note = $visit->clinicalNotes()->make(['body' => $body]);
        $note->doctor()->associate($visit->doctor);
        $note->save();
    }

    $this->actingAs($this->doctor)->get(route('consultations.show', $this->appointment))
        ->assertInertia(fn ($page) => $page->component('consultations/attend')
            ->has('notes', 1)->where('notes.0.body', 'mía'));

    foreach ([$foreign->doctor->user, $this->reception, User::factory()->admin()->create()] as $user) {
        $this->actingAs($user)->get(route('consultations.show', $this->appointment))->assertForbidden();
    }
});

test('the note draft is kept on the server until the visit is finished', function () {
    $this->appointment->update(['status' => AppointmentStatus::Arrived]);
    $draft = route('consultations.draft', $this->appointment);

    $this->actingAs($this->doctor)->putJson($draft, ['body' => 'A medias'])->assertOk()->assertJsonStructure(['saved_at']);
    $this->get(route('consultations.show', $this->appointment))
        ->assertInertia(fn ($page) => $page->where('draft.body', 'A medias')->where('writable', true));
    expect($this->appointment->refresh()->toArray())->not->toHaveKey('note_draft');

    foreach ([$this->reception, User::factory()->admin()->create(), Appointment::factory()->create()->doctor->user] as $user) {
        $this->actingAs($user)->putJson($draft, ['body' => 'x'])->assertForbidden();
    }

    // Aunque recepción la cierre antes, el médico no pierde lo escrito.
    $this->actingAs($this->reception)->patch(route('agenda.status', $this->appointment), ['status' => 'attended']);
    $this->actingAs($this->doctor)->post(route('consultations.finish', $this->appointment), ['body' => 'Lista'])->assertSessionHasNoErrors();

    expect($this->appointment->refresh()->note_draft)->toBeNull();
    $this->putJson($draft, ['body' => 'tarde'])->assertStatus(409);
});

test('notes with characters that cannot be stored are rejected', function (string $bad) {
    $this->appointment->update(['status' => AppointmentStatus::Arrived]);
    $this->actingAs($this->doctor);

    foreach (['consultations.finish', 'agenda.notes.store'] as $route) {
        $this->post(route($route, $this->appointment), ['body' => "antes{$bad}después"])->assertSessionHasErrors('body');
    }
    $this->assertDatabaseCount('clinical_notes', 0);

    // Tildes, eñes, emojis y saltos de línea sí pasan.
    $this->post(route('consultations.finish', $this->appointment), ['body' => "Niño 👨‍👩‍👧 bien ✅\nsigue"])->assertSessionHasNoErrors();
})->with(['nulo' => ["\0"], 'espacio invisible' => ["\u{200B}"], 'marca de cita de IA' => ["\u{E200}"], 'carácter roto' => ["\u{FFFD}"]]);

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
