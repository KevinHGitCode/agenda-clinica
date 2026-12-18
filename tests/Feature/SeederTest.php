<?php

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\User;

test('the demo seeder creates a small set without overlaps', function () {
    $this->seed();

    expect([User::count(), Doctor::count(), Service::count(), Patient::count(), Appointment::count()])
        ->toBe([5, 3, 5, 5, 5]);

    foreach (Appointment::all() as $a) {
        $overlaps = Appointment::whereKeyNot($a->id)->where('doctor_id', $a->doctor_id)
            ->where('starts_at', '<', $a->ends_at)->where('ends_at', '>', $a->starts_at)->exists();

        expect($overlaps)->toBeFalse();
    }
});
