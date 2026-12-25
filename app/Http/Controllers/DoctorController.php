<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\DoctorRequest;
use App\Models\Doctor;
use App\Models\Service;
use App\Models\Site;
use App\Models\WorkSchedule;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Los médicos se crean en Usuarios; aquí se define qué atienden y cuándo. */
class DoctorController extends Controller
{
    public function index(): Response
    {
        $doctors = Doctor::with(['user', 'services', 'workSchedules'])
            ->whereRelation('user', 'role', Role::Doctor->value)
            ->get()
            ->sortBy('user.name')
            ->values()
            ->map(fn (Doctor $doctor) => [
                'id' => $doctor->id,
                'name' => $doctor->user->name,
                'specialty' => $doctor->specialty,
                'active' => $doctor->user->active,
                'services' => $doctor->services->map(fn (Service $service) => [
                    'id' => $service->id,
                    'duration_minutes' => $service->pivot->getAttribute('duration_minutes'),
                ]),
                'schedules' => $doctor->workSchedules->sortBy(['weekday', 'start_time'])->values()->map(fn (WorkSchedule $schedule) => [
                    'weekday' => $schedule->weekday,
                    'site_id' => $schedule->site_id,
                    'start_time' => substr($schedule->start_time, 0, 5),
                    'end_time' => substr($schedule->end_time, 0, 5),
                ]),
            ]);

        return Inertia::render('doctors/index', [
            'doctors' => $doctors,
            'services' => Service::orderBy('name')->get(['id', 'name', 'duration_minutes', 'active']),
            'sites' => Site::orderBy('name')->get(['id', 'name', 'active']),
        ]);
    }

    public function update(DoctorRequest $request, Doctor $doctor): RedirectResponse
    {
        DB::transaction(function () use ($request, $doctor) {
            $doctor->services()->sync($request->safe()->collect('services')->mapWithKeys(
                fn (array $service) => [$service['id'] => ['duration_minutes' => $service['duration_minutes'] ?? null]],
            )->all());

            // El horario se reemplaza completo: nada más apunta a estas filas.
            $doctor->workSchedules()->delete();
            $doctor->workSchedules()->createMany($request->validated('schedules', []));
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Médico actualizado.']);

        return to_route('doctors.index');
    }
}
