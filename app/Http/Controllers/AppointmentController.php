<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Http\Requests\AppointmentRequest;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\Site;
use App\Support\DayAvailability;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    public function index(Request $request): Response
    {
        $input = $request->validate(['date' => ['nullable', 'date_format:Y-m-d'], 'site' => ['nullable', 'integer']]);
        $user = $request->user();
        $now = CarbonImmutable::now(config('app.clinic_timezone'));
        $day = CarbonImmutable::parse($input['date'] ?? $now->toDateString(), config('app.clinic_timezone'));

        $sites = Site::where('active', true)->orderBy('name')->get(['id', 'name']);
        $site = $sites->firstWhere('id', (int) ($input['site'] ?? $user->site_id)) ?? $sites->first();

        $doctors = Doctor::with(['user', 'services'])
            ->whereRelation('user', 'role', Role::Doctor->value)
            ->when($user->role === Role::Doctor, fn ($q) => $q->where('user_id', $user->id))
            ->get()->sortBy('user.name')->values();

        $appointments = $site === null ? collect() : Appointment::with(['patient', 'service'])
            ->where('site_id', $site->id)
            ->whereNot('status', AppointmentStatus::Cancelled)
            ->where('starts_at', '>=', $day->utc())->where('starts_at', '<', $day->addDay()->utc())
            ->whereIn('doctor_id', $doctors->pluck('id'))
            ->orderBy('starts_at')->get();

        $columns = [];

        foreach ($site === null ? [] : $doctors as $doctor) {
            $availability = new DayAvailability($doctor, $site, $day);
            $own = $appointments->where('doctor_id', $doctor->id);

            if ($own->isEmpty() && $availability->windows === []) {
                continue;
            }

            $columns[] = [
                'id' => $doctor->id,
                'name' => $doctor->user->name,
                'specialty' => $doctor->specialty,
                'windows' => $availability->windows,
                // En días pasados ya no hay nada que ofrecer.
                'gaps' => $day->toDateString() < $now->toDateString() || ! $doctor->user->active ? [] : $availability->gaps(),
                'appointments' => $own->map(fn (Appointment $a) => [
                    'id' => $a->id,
                    'patient_id' => $a->patient_id,
                    'patient' => $a->patient->first_name.' '.$a->patient->last_name,
                    'doctor_id' => $a->doctor_id,
                    'service_id' => $a->service_id,
                    'service' => $a->service->name,
                    'status' => $a->status->value,
                    'start' => (int) $day->diffInMinutes($a->starts_at),
                    'end' => (int) $day->diffInMinutes($a->ends_at),
                ])->values(),
            ];
        }

        return Inertia::render('agenda/index', [
            'date' => $day->toDateString(),
            'today' => $now->toDateString(),
            'now' => $now->hour * 60 + $now->minute,
            'siteId' => $site?->id,
            'sites' => $sites,
            'columns' => $columns,
            // Para agendar: quién está activo y qué atiende.
            'doctors' => $doctors->where('user.active', true)->values()->map(fn (Doctor $doctor) => [
                'id' => $doctor->id,
                'name' => $doctor->user->name,
                'services' => $doctor->services->where('active', true)->values()->map(fn (Service $service) => [
                    'id' => $service->id,
                    'name' => $service->name,
                    'duration' => $service->pivot->getAttribute('duration_minutes') ?? $service->duration_minutes,
                ]),
            ]),
        ]);
    }

    /** Horas libres para el formulario de la cita. */
    public function slots(Request $request): JsonResponse
    {
        $input = $request->validate([
            'doctor_id' => ['required', Rule::exists('doctors', 'id')],
            'site_id' => ['required', Rule::exists('sites', 'id')],
            'date' => ['required', 'date_format:Y-m-d'],
            'duration' => ['required', 'integer', 'between:5,480'],
            'ignore' => ['nullable', 'integer'],
        ]);

        $availability = new DayAvailability(
            Doctor::findOrFail($request->integer('doctor_id')),
            Site::findOrFail($request->integer('site_id')),
            CarbonImmutable::parse($input['date'], config('app.clinic_timezone')),
            isset($input['ignore']) ? (int) $input['ignore'] : null,
        );

        return response()->json($availability->freeStarts((int) $input['duration']));
    }

    public function patients(Request $request): JsonResponse
    {
        $query = Patient::query();

        foreach (preg_split('/\s+/', $request->string('search')->limit(100, '')->toString(), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $word) {
            $query->whereAny(['first_name', 'last_name', 'document_number'], 'like', "%{$word}%");
        }

        return response()->json($query->orderBy('last_name')->limit(8)->get()->map(fn (Patient $p) => [
            'id' => $p->id,
            'name' => "$p->first_name $p->last_name",
            'document' => "$p->document_type $p->document_number",
        ]));
    }

    public function store(AppointmentRequest $request): RedirectResponse
    {
        $appointment = new Appointment(['patient_id' => $request->integer('patient_id')]);
        $appointment->creator()->associate($request->user());

        $this->save($request, $appointment);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cita agendada.']);

        return back();
    }

    public function update(AppointmentRequest $request, Appointment $appointment): RedirectResponse
    {
        if (! in_array($appointment->status, [AppointmentStatus::Scheduled, AppointmentStatus::Confirmed], true)) {
            throw ValidationException::withMessages(['time' => 'Esa cita ya no se puede reprogramar.']);
        }

        $this->save($request, $appointment);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cita reprogramada.']);

        return back();
    }

    public function status(Request $request, Appointment $appointment): RedirectResponse
    {
        $input = $request->validate([
            'status' => ['required', Rule::enum(AppointmentStatus::class)],
            'cancel_reason' => ['nullable', 'required_if:status,cancelled', 'string', 'max:255'],
        ], ['cancel_reason.required_if' => 'Escribe el motivo de la cancelación.']);
        $to = AppointmentStatus::from($input['status']);

        Gate::authorize('setStatus', [$appointment, $to]);

        $allowed = match ($appointment->status) {
            AppointmentStatus::Scheduled => [AppointmentStatus::Confirmed, AppointmentStatus::Attended, AppointmentStatus::NoShow, AppointmentStatus::Cancelled],
            AppointmentStatus::Confirmed => [AppointmentStatus::Attended, AppointmentStatus::NoShow, AppointmentStatus::Cancelled],
            // Corregir un clic equivocado.
            AppointmentStatus::Attended => [AppointmentStatus::NoShow],
            AppointmentStatus::NoShow => [AppointmentStatus::Attended],
            AppointmentStatus::Cancelled => [],
        };

        if (! in_array($to, $allowed, true)) {
            throw ValidationException::withMessages(['status' => 'Ese cambio de estado no está permitido.']);
        }

        if (in_array($to, [AppointmentStatus::Attended, AppointmentStatus::NoShow], true) && $appointment->starts_at->isFuture()) {
            throw ValidationException::withMessages(['status' => 'La cita todavía no ha empezado.']);
        }

        $appointment->update([
            'status' => $to,
            'cancel_reason' => $to === AppointmentStatus::Cancelled ? $input['cancel_reason'] : null,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cita actualizada.']);

        return back();
    }

    private function save(AppointmentRequest $request, Appointment $appointment): void
    {
        DB::transaction(function () use ($request, $appointment) {
            // Bloquear al médico primero: así dos recepcionistas no toman la misma hora.
            Doctor::whereKey($request->integer('doctor_id'))->lockForUpdate()->first();

            $doctor = $request->doctor();

            if ($problem = $request->doctorProblem($doctor)) {
                throw ValidationException::withMessages(['doctor_id' => $problem]);
            }

            $day = CarbonImmutable::parse($request->validated('date'), config('app.clinic_timezone'));
            $start = DayAvailability::minutes($request->validated('time'));
            $end = $start + $request->duration($doctor);
            $availability = new DayAvailability($doctor, $request->site(), $day, $appointment->id);

            if ($problem = $availability->problem($start, $end)) {
                throw ValidationException::withMessages(['time' => $problem]);
            }

            $appointment->fill([
                ...$request->safe()->only(['doctor_id', 'service_id', 'site_id']),
                'starts_at' => $day->addMinutes($start)->utc(),
                'ends_at' => $day->addMinutes($end)->utc(),
                // Si cambia la hora, hay que volver a confirmar.
                'status' => AppointmentStatus::Scheduled,
                'cancel_reason' => null,
            ])->save();
        });
    }
}
