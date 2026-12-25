<?php

use App\Enums\Role;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\User;

beforeEach(function () {
    $this->data = ['document_type' => 'CC', 'document_number' => '000111', 'first_name' => 'Ana', 'last_name' => 'Ruiz'];
});

test('reception and administrators register patients without duplicates', function (Role $role) {
    $this->actingAs(User::factory()->create(['role' => $role]));

    $this->post(route('patients.store'), $this->data)->assertSessionHasNoErrors();
    $patient = Patient::sole();
    $this->post(route('patients.store'), $this->data)->assertSessionHasErrors('document_number');
    // El mismo número con otro tipo es otra persona, y editar no choca consigo mismo.
    $this->post(route('patients.store'), [...$this->data, 'document_type' => 'TI'])->assertSessionHasNoErrors();
    $this->put(route('patients.update', $patient), [...$this->data, 'phone' => '3000000000'])->assertSessionHasNoErrors();

    expect($patient->refresh()->phone)->toBe('3000000000');
})->with([Role::Admin, Role::Reception]);

test('patients can be searched by name or document', function () {
    $this->actingAs(User::factory()->create());
    Patient::factory()->create($this->data);
    Patient::factory()->create(['first_name' => 'Luis', 'last_name' => 'Gil', 'document_number' => '999']);

    foreach (['ana ruiz', '000111', 'Rui'] as $search) {
        $this->get(route('patients.index', ['search' => $search]))
            ->assertInertia(fn ($page) => $page->has('patients.data', 1)->where('patients.data.0.first_name', 'Ana'));
    }
});

test('a doctor only sees their own patients and cannot change them', function () {
    $doctor = Doctor::factory()->create();
    $mine = Appointment::factory()->create(['doctor_id' => $doctor->id])->patient;
    $other = Appointment::factory()->create()->patient;
    $this->actingAs($doctor->user);

    $this->get(route('patients.index'))
        ->assertInertia(fn ($page) => $page->has('patients.data', 1)->where('patients.data.0.id', $mine->id));
    $this->get(route('patients.show', $mine))->assertOk()->assertInertia(fn ($page) => $page->has('appointments', 1));
    $this->get(route('patients.show', $other))->assertForbidden();
    $this->post(route('patients.store'), $this->data)->assertForbidden();
    $this->put(route('patients.update', $mine), $this->data)->assertForbidden();
});

test('the agenda popup gets the record as json, without history or notes', function () {
    $doctor = Doctor::factory()->create();
    $mine = Appointment::factory()->create(['doctor_id' => $doctor->id])->patient;
    $other = Appointment::factory()->create()->patient;
    $this->actingAs($doctor->user);

    $this->getJson(route('patients.show', $mine))->assertOk()
        ->assertJsonPath('patient.id', $mine->id)->assertJsonMissingPath('appointments')->assertJsonMissingPath('visits');
    $this->getJson(route('patients.show', $other))->assertForbidden();
});

test('a doctor without a doctor profile sees no patients', function () {
    Appointment::factory()->create();
    $this->actingAs(User::factory()->doctor()->create());

    $this->get(route('patients.index'))->assertInertia(fn ($page) => $page->has('patients.data', 0));
});
