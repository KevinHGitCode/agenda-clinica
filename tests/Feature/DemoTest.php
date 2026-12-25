<?php

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Models\Appointment;
use App\Models\ClinicalNote;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\User;
use App\Support\DayAvailability;
use Database\Seeders\DatabaseSeeder;

test('the demo data is plentiful, around today and consistent', function () {
    // Un domingo, el caso en que la agenda podría quedar vacía.
    $this->travelTo('2027-01-10 15:00:00');
    $this->seed(DatabaseSeeder::class);

    $appointments = Appointment::where('status', '!=', AppointmentStatus::Cancelled)->orderBy('starts_at')->get();

    expect([User::count(), Doctor::count(), Service::count()])->toBe([5, 3, 5])
        ->and(Patient::count())->toBe(30)
        ->and($appointments->filter(fn ($a) => $a->starts_at->isSameDay(now()))->count())->toBeGreaterThan(3)
        ->and($appointments->where('starts_at', '>', now()->addDays(5))->count())->toBeGreaterThan(0);

    foreach ($appointments as $a) {
        $local = $a->starts_at->setTimezone('America/Bogota');
        $start = DayAvailability::minutes($local->format('H:i'));
        $availability = new DayAvailability($a->doctor, $a->site, $local->startOfDay(), $a->id);

        // Sin cruces, dentro del horario y fuera de bloqueos.
        expect($availability->problem($start, $start + (int) $a->starts_at->diffInMinutes($a->ends_at)))->toBeNull();
    }

    // Nada futuro figura como ya atendido.
    expect($appointments->where('starts_at', '>', now())->whereIn('status', [AppointmentStatus::Attended, AppointmentStatus::NoShow]))->toBeEmpty();
});

test('one click demo access only works when enabled', function (Role $role) {
    $this->seed(DatabaseSeeder::class);

    config(['app.demo' => false]);
    $this->post(route('demo.login', $role))->assertNotFound();
    $this->assertGuest();

    config(['app.demo' => true]);
    $this->post(route('demo.login', $role))->assertRedirect(route('dashboard'));
    expect(auth()->user()->role)->toBe($role);
})->with(Role::cases());

test('only demo accounts get a portrait', function () {
    expect(User::factory()->make(['email' => 'perez@ejemplo.test'])->avatar)->toBe('/images/avatars/perez.jpg')
        ->and(User::factory()->make(['email' => 'perez@example.com'])->avatar)->toBeNull();
});

test('the public demo can be seeded in production, with stories that advance', function () {
    app()->detectEnvironment(fn () => 'production');
    config(['app.demo' => true]);
    $this->artisan('db:seed', ['--force' => true])->assertSuccessful();

    $note = ClinicalNote::with('appointment')->oldest()->oldest('id')->first();
    $story = ClinicalNote::where('doctor_id', $note->doctor_id)
        ->whereRelation('appointment', 'patient_id', $note->appointment->patient_id)
        ->oldest()->pluck('body');

    expect($story->first())->toStartWith('## ')
        ->and($story->unique()->count())->toBeGreaterThan(1)
        ->and($note->created_at->equalTo($note->appointment->ends_at))->toBeTrue();
});

test('nothing is wiped outside the public demo', function () {
    config(['app.demo' => false]);
    $user = User::factory()->create();

    $this->artisan('demo:reset')->assertFailed();
    expect($user->fresh())->not->toBeNull();
});
