<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\ClinicalNote;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** Las notas solo se agregan: no se editan ni se borran, para conservar el historial. */
class ClinicalNoteController extends Controller
{
    public function store(Request $request, Appointment $appointment): RedirectResponse
    {
        Gate::authorize('addNote', $appointment);

        $input = $request->validate(
            ['body' => ['required', 'string', 'max:5000', 'not_regex:'.ClinicalNote::UNSUPPORTED]],
            ['body.required' => 'Escribe la nota.', 'body.max' => 'Usa máximo :max caracteres.', 'body.not_regex' => 'La nota tiene caracteres que no se pueden guardar.'],
        );

        if ($appointment->status === AppointmentStatus::Cancelled || ! $appointment->canBeSeen()) {
            throw ValidationException::withMessages(['body' => 'Solo se anotan citas que ya empezaron y no están canceladas.']);
        }

        $note = $appointment->clinicalNotes()->make($input);
        $note->doctor()->associate($appointment->doctor);
        $note->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Nota guardada.']);

        return back();
    }
}
