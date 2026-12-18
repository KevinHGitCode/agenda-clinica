<?php

namespace App\Http\Controllers;

use App\Http\Requests\PatientRequest;
use App\Models\Appointment;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function show(Patient $patient): Response
    {
        Gate::authorize('view', $patient);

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
