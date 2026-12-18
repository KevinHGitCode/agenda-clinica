<?php

namespace App\Policies;

use App\Models\Patient;
use App\Models\User;

/** Crear y editar lo controla el middleware role: de la ruta. */
class PatientPolicy
{
    public function view(User $user, Patient $patient): bool
    {
        return Patient::visibleTo($user)->whereKey($patient->getKey())->exists();
    }
}
