<?php

namespace App\Policies;

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Models\Appointment;
use App\Models\User;

class AppointmentPolicy
{
    /** El médico solo marca si atendió a sus propios pacientes. */
    public function setStatus(User $user, Appointment $appointment, AppointmentStatus $to): bool
    {
        if ($user->role !== Role::Doctor) {
            return true;
        }

        return $appointment->doctor_id === $user->doctor?->id
            && in_array($to, [AppointmentStatus::Attended, AppointmentStatus::NoShow], true);
    }
}
