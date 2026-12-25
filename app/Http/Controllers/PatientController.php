<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Http\Requests\PatientRequest;
use App\Models\Appointment;
use App\Models\ClinicalNote;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class PatientController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->limit(100, '')->toString();
        $query = Patient::visibleTo($request->user());

        // Cada palabra debe aparecer en algún campo: así "ana ruiz" encuentra a Ana Ruiz.
        foreach (preg_split('/\s+/', $search, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $word) {
            $query->whereAny(['first_name', 'last_name', 'document_number'], 'like', "%{$word}%");
        }

        return Inertia::render('patients/index', [
            'patients' => $query->orderBy('last_name')->orderBy('first_name')->paginate(10)->withQueryString()
                ->through(fn (Patient $patient) => $this->present($patient)),
            'search' => $search,
        ]);
    }

    public function show(Request $request, Patient $patient): Response|JsonResponse
    {
        Gate::authorize('view', $patient);

        // La agenda pide los datos básicos para su ventana emergente.
        if ($request->wantsJson()) {
            return response()->json(['patient' => $this->present($patient)])->header('Vary', 'Accept');
        }

        return Inertia::render('patients/show', [
            'patient' => $this->present($patient),
            'appointments' => $patient->appointments()->with(['service', 'doctor.user'])->latest('starts_at')->limit(50)->get()
                ->map(fn (Appointment $appointment) => [
                    'id' => $appointment->id,
                    'starts_at' => $appointment->starts_at->toIso8601String(),
                    'service' => $appointment->service->name,
                    'doctor' => $appointment->doctor->user->name,
                    'status' => $appointment->status->value,
                ]),
            'visits' => $this->visits($request->user(), $patient),
        ]);
    }

    public function store(PatientRequest $request): RedirectResponse
    {
        $patient = Patient::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Paciente registrado.']);

        return to_route('patients.show', $patient);
    }

    public function update(PatientRequest $request, Patient $patient): RedirectResponse
    {
        $patient->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Paciente actualizado.']);

        return back();
    }

    /**
     * Citas que el médico puede anotar, con sus notas. Los demás roles no reciben nada.
     *
     * @return Collection<int, array{id: int, starts_at: string, service: string, notes: Collection<int, array{id: int, body: string, created_at: string|null}>}>|null
     */
    private function visits(User $user, Patient $patient): ?Collection
    {
        $doctor = $user->role === Role::Doctor ? $user->doctor : null;

        if ($doctor === null) {
            return null;
        }

        return $patient->appointments()
            ->where('doctor_id', $doctor->id)
            ->whereNot('status', AppointmentStatus::Cancelled)
            ->where('starts_at', '<=', now())
            ->with(['service', 'clinicalNotes' => fn ($q) => $q->where('doctor_id', $doctor->id)->oldest()])
            ->latest('starts_at')->limit(50)->get()
            ->toBase()->map(fn (Appointment $appointment) => [
                'id' => $appointment->id,
                'starts_at' => $appointment->starts_at->toIso8601String(),
                'service' => $appointment->service->name,
                'notes' => $appointment->clinicalNotes->toBase()->map(fn (ClinicalNote $note) => [
                    'id' => $note->id,
                    'body' => $note->body,
                    'created_at' => $note->created_at?->toIso8601String(),
                ]),
            ]);
    }

    /** @return array<string, mixed> */
    private function present(Patient $patient): array
    {
        return [
            ...$patient->only(['id', 'document_type', 'document_number', 'first_name', 'last_name', 'phone', 'email']),
            'birth_date' => $patient->birth_date?->format('Y-m-d'),
            'age' => $patient->birth_date?->age,
        ];
    }
}
