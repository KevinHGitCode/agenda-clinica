<?php

namespace App\Policies;

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Models\Appointment;
use App\Models\User;

class AppointmentPolicy
{
    /** Las notas son del médico que atiende la cita; ni el administrador las ve. */
    public function addNote(User $user, Appointment $appointment): bool
    {
        return $user->role === Role::Doctor && $appointment->doctor_id === $user->doctor?->id;
    }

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
