<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\ClinicalNote;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/** Consulta externa: la fila de pacientes del médico. */
class ConsultationController extends Controller
{
    public function index(Request $request): Response
    {
        $input = $request->validate(['date' => ['nullable', 'date_format:Y-m-d'], 'appointment' => ['nullable', 'integer']]);
        $zone = config('app.clinic_timezone');
        $now = CarbonImmutable::now($zone);
        $day = CarbonImmutable::parse($input['date'] ?? $now->toDateString(), $zone);
        $doctorId = $request->user()->doctor->id ?? 0;

        $appointments = Appointment::with(['patient', 'service', 'site'])
            ->where('doctor_id', $doctorId)
            ->whereNot('status', AppointmentStatus::Cancelled)
            ->where('starts_at', '>=', $day->utc())->where('starts_at', '<', $day->addDay()->utc())
            ->orderBy('starts_at')->get();

        $selected = $appointments->firstWhere('id', (int) ($input['appointment'] ?? 0));

        return Inertia::render('consultations/index', [
            'date' => $day->toDateString(),
            'today' => $now->toDateString(),
            'appointments' => $appointments->map(fn (Appointment $a) => $this->present($a))->values(),
            'current' => $selected === null ? null : $this->detail($selected),
        ]);
    }

    /** La vista de atención: el paciente, sus consultas anteriores y la nota de hoy. */
    public function show(Appointment $appointment): Response
    {
        Gate::authorize('addNote', $appointment);

        $doctorId = $appointment->doctor_id;
        $zone = config('app.clinic_timezone');

        return Inertia::render('consultations/attend', [
            'current' => $this->detail($appointment),
            'date' => $appointment->starts_at->setTimezone($zone)->toDateString(),
            // Las notas, solo las propias.
            'notes' => ClinicalNote::with('appointment.service')
                ->where('doctor_id', $doctorId)
                ->whereRelation('appointment', 'patient_id', $appointment->patient->getKey())
                ->latest()->latest('id')->limit(20)->get()
                ->map(fn (ClinicalNote $note) => [
                    'id' => $note->getKey(),
                    'body' => $note->getAttribute('body'),
                    'date' => $note->appointment->starts_at->setTimezone($zone)->format('d/m/Y'),
                    'service' => $note->appointment->service->name,
                ]),
            // De las consultas se ve quién atendió y cuándo, con cualquier médico.
            'history' => Appointment::with(['service', 'doctor.user'])
                ->where('patient_id', $appointment->patient->getKey())
                ->whereKeyNot($appointment->getKey())
                ->where('status', AppointmentStatus::Attended)
                ->latest('starts_at')->limit(20)->get()
                ->map(fn (Appointment $a) => [
                    'id' => $a->getKey(),
                    'date' => $a->starts_at->setTimezone($zone)->format('d/m/Y'),
                    'service' => $a->service->name,
                    'doctor' => $a->doctor->user->name,
                ]),
        ]);
    }

    /** Guarda la nota (si la hay) y marca la cita como atendida, todo o nada. */
    public function finish(Request $request, Appointment $appointment): RedirectResponse
    {
        Gate::authorize('setStatus', [$appointment, AppointmentStatus::Attended]);

        $input = $request->validate(['body' => ['nullable', 'string', 'max:5000']], ['body.max' => 'Usa máximo :max caracteres.']);

        DB::transaction(function () use ($input, $appointment) {
            $appointment = Appointment::whereKey($appointment->getKey())->lockForUpdate()->firstOrFail();

            if (! in_array($appointment->status, AppointmentStatus::PENDING, true) || ! $appointment->canBeSeen()) {
                throw ValidationException::withMessages(['body' => 'Esta cita no se puede finalizar todavía o ya se cerró.']);
            }

            $appointment->update(['status' => AppointmentStatus::Attended]);

            if (filled($input['body'] ?? null)) {
                $note = $appointment->clinicalNotes()->make(['body' => $input['body']]);
                $note->doctor()->associate($appointment->doctor);
                $note->save();
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Consulta finalizada.']);

        return to_route('consultations.index', ['date' => $appointment->starts_at->setTimezone(config('app.clinic_timezone'))->toDateString()]);
    }

    /** @return array<string, mixed> */
    private function present(Appointment $appointment): array
    {
        return [
            'id' => $appointment->getKey(),
            'patient_id' => $appointment->patient->getKey(),
            'patient' => $appointment->patient->first_name.' '.$appointment->patient->last_name,
            'service' => $appointment->service->name,
            'site' => $appointment->site->name,
            'time' => $appointment->starts_at->setTimezone(config('app.clinic_timezone'))->format('H:i'),
            'status' => $appointment->status->value,
            'can_be_seen' => $appointment->canBeSeen(),
        ];
    }

    /** @return array<string, mixed> */
    private function detail(Appointment $appointment): array
    {
        return [
            ...$this->present($appointment),
            'age' => $appointment->patient->birth_date?->age,
            'document' => $appointment->patient->document_type.' '.$appointment->patient->document_number,
            'phone' => $appointment->patient->phone,
            'email' => $appointment->patient->email,
        ];
    }
}
