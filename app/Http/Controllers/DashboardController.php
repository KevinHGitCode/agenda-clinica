<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Models\Appointment;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Resumen del día. El médico ve lo suyo, recepción su sede y el administrador todo. */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $now = CarbonImmutable::now(config('app.clinic_timezone'));
        $day = $now->startOfDay();

        $visible = fn (): Builder => Appointment::query()
            ->when($user->role === Role::Doctor, fn (Builder $q) => $q->where('doctor_id', $user->doctor->id ?? 0))
            ->when($user->role === Role::Reception && $user->site_id, fn (Builder $q) => $q->where('site_id', $user->site_id));

        $today = $visible()->with(['patient', 'service', 'doctor.user', 'site'])
            ->whereNot('status', AppointmentStatus::Cancelled)
            ->where('starts_at', '>=', $day->utc())->where('starts_at', '<', $day->addDay()->utc())
            ->orderBy('starts_at')->get();

        $next = $today->first(fn (Appointment $a) => $a->ends_at->isFuture()
            && in_array($a->status, [AppointmentStatus::Scheduled, AppointmentStatus::Confirmed], true));

        return Inertia::render('dashboard', [
            'date' => $day->toDateString(),
            'stats' => [
                'today' => $today->count(),
                'unconfirmed' => $today->where('status', AppointmentStatus::Scheduled)->count(),
                'attended' => $today->where('status', AppointmentStatus::Attended)->count(),
                'noShows' => $visible()->where('status', AppointmentStatus::NoShow)
                    ->where('starts_at', '>=', $day->startOfWeek()->utc())->where('starts_at', '<', $day->addDay()->utc())
                    ->count(),
            ],
            'nextId' => $next?->getKey(),
            'appointments' => $today->map(fn (Appointment $a) => [
                'id' => $a->getKey(),
                'patient_id' => $a->patient->getKey(),
                'patient' => $a->patient->first_name.' '.$a->patient->last_name,
                'service' => $a->service->name,
                'doctor' => $a->doctor->user->name,
                'site' => $a->site->name,
                'time' => $a->starts_at->setTimezone(config('app.clinic_timezone'))->format('H:i'),
                'status' => $a->status->value,
            ])->values(),
        ]);
    }
}
