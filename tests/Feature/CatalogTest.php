<?php

use App\Enums\Role;
use App\Models\Doctor;
use App\Models\Service;
use App\Models\Site;
use App\Models\User;

test('only administrators manage services and doctors', function (Role $role) {
    $doctor = Doctor::factory()->create();
    $this->actingAs(User::factory()->create(['role' => $role]));

    $this->get(route('services.index'))->assertForbidden();
    $this->post(route('services.store'), ['name' => 'X', 'duration_minutes' => 30])->assertForbidden();
    $this->get(route('doctors.index'))->assertForbidden();
    $this->put(route('doctors.update', $doctor), ['services' => [], 'schedules' => []])->assertForbidden();
})->with([Role::Reception, Role::Doctor]);

test('an administrator creates and deactivates a service', function () {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('services.store'), ['name' => 'Ecografía', 'duration_minutes' => 40, 'price' => ''])->assertSessionHasNoErrors();
    $service = Service::sole();
    $this->put(route('services.update', $service), ['name' => 'Ecografía', 'duration_minutes' => 45, 'active' => false])->assertSessionHasNoErrors();

    expect($service->refresh())->duration_minutes->toBe(45)->active->toBeFalse()->price->toBeNull();
    $this->post(route('services.store'), ['name' => 'Ecografía', 'duration_minutes' => 1])
        ->assertSessionHasErrors(['name', 'duration_minutes']);
});

test('an administrator sets the services and weekly schedule of a doctor', function () {
    $this->actingAs(User::factory()->admin()->create());
    $doctor = Doctor::factory()->create();
    $service = Service::factory()->create();
    $site = Site::factory()->create();
    $slot = ['weekday' => 1, 'site_id' => $site->id, 'start_time' => '08:00', 'end_time' => '12:00'];

    $this->put(route('doctors.update', $doctor), [
        'services' => [['id' => $service->id, 'duration_minutes' => 20]],
        'schedules' => [$slot, [...$slot, 'start_time' => '14:00', 'end_time' => '18:00']],
    ])->assertSessionHasNoErrors();

    expect($doctor->services()->sole()->pivot->getAttribute('duration_minutes'))->toBe(20)
        ->and($doctor->workSchedules()->count())->toBe(2);
    $this->get(route('doctors.index'))->assertOk();

    // Un cruce o una hora invertida no cambia lo guardado.
    $this->put(route('doctors.update', $doctor), ['services' => [], 'schedules' => [$slot, [...$slot, 'start_time' => '11:00', 'end_time' => '13:00']]])
        ->assertSessionHasErrors('schedules.1.start_time');
    $this->put(route('doctors.update', $doctor), ['services' => [], 'schedules' => [[...$slot, 'end_time' => '07:00']]])
        ->assertSessionHasErrors('schedules.0.end_time');

    expect($doctor->workSchedules()->count())->toBe(2)->and($doctor->services()->count())->toBe(1);

    // Vaciar todo también se puede.
    $this->put(route('doctors.update', $doctor), ['services' => [], 'schedules' => []])->assertSessionHasNoErrors();
    expect($doctor->workSchedules()->count())->toBe(0);
});
