<?php

namespace App\Http\Controllers;

use App\Enums\AppointmentStatus;
use App\Enums\Role;
use App\Http\Requests\TimeBlockRequest;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Site;
use App\Models\TimeBlock;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/** Un bloqueo sí se puede borrar: no es historial, solo impide agendar. */
class TimeBlockController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('time-blocks/index', [
            'blocks' => TimeBlock::with(['doctor.user', 'site'])->where('ends_at', '>', now())->orderBy('starts_at')->get()
                ->map(fn (TimeBlock $block) => [
                    'id' => $block->id,
                    'starts_at' => $block->starts_at->toIso8601String(),
                    'ends_at' => $block->ends_at->toIso8601String(),
                    'reason' => $block->reason,
                    'doctor' => $block->doctor?->user->name,
                    'site' => $block->site?->name,
                ]),
            'doctors' => Doctor::with('user')->whereRelation('user', 'role', Role::Doctor->value)->get()
                ->sortBy('user.name')->values()
                ->map(fn (Doctor $doctor) => ['id' => $doctor->id, 'name' => $doctor->user->name]),
            'sites' => Site::where('active', true)->orderBy('name')->get(['id', 'name']),
            'timezone' => config('app.clinic_timezone'),
        ]);
    }

    public function store(TimeBlockRequest $request): RedirectResponse
    {
        $block = TimeBlock::create($request->blockData());

        // El bloqueo no cancela nada: se avisa para que alguien reprograme.
        $affected = Appointment::whereNot('status', AppointmentStatus::Cancelled)
            ->where('starts_at', '<', $block->ends_at)
            ->where('ends_at', '>', $block->starts_at)
            ->when($block->doctor_id, fn ($query, $id) => $query->where('doctor_id', $id))
            ->when($block->site_id, fn ($query, $id) => $query->where('site_id', $id))
            ->count();

        Inertia::flash('toast', $affected === 0
            ? ['type' => 'success', 'message' => 'Bloqueo creado.']
            : ['type' => 'warning', 'message' => "Bloqueo creado. Citas dentro de ese rango: $affected. Hay que reprogramarlas."]);

        return to_route('time-blocks.index');
    }

    public function destroy(TimeBlock $timeBlock): RedirectResponse
    {
        $timeBlock->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Bloqueo eliminado.']);

        return to_route('time-blocks.index');
    }
}
