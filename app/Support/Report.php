<?php

namespace App\Support;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\TimeBlock;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;

/**
 * Los cuatro reportes con una misma forma (cifras, gráfica y tabla), para que
 * pantalla, CSV y PDF salgan de los mismos datos. Ninguno lee notas clínicas.
 *
 * @phpstan-type Result array{title: string, columns: list<string>, rows: list<list<string|int>>, stats: list<array{label: string, value: string}>, chart: array{title: string, bars: list<array{label: string, value: int, text: string}>}}
 */
class Report
{
    public const TYPES = ['appointments', 'absences', 'occupancy', 'income'];

    private const STATUS = [
        'scheduled' => 'Programada', 'confirmed' => 'Confirmada', 'arrived' => 'En sala',
        'attended' => 'Atendida', 'no_show' => 'No asistió', 'cancelled' => 'Cancelada',
    ];

    /** @param CarbonImmutable $from y $to son días en la hora de la clínica, ambos incluidos */
    public function __construct(
        private CarbonImmutable $from,
        private CarbonImmutable $to,
        private ?int $doctorId = null,
        private ?int $siteId = null,
    ) {}

    /** @return Result */
    public function build(string $type): array
    {
        return match ($type) {
            'absences' => $this->absences(),
            'occupancy' => $this->occupancy(),
            'income' => $this->income(),
            default => $this->appointments(),
        };
    }

    /** @return Collection<int, Appointment> */
    private function query(): Collection
    {
        return Appointment::with(['patient', 'doctor.user', 'service', 'site'])
            ->where('starts_at', '>=', $this->from->utc())
            ->where('starts_at', '<', $this->to->addDay()->utc())
            ->when($this->doctorId, fn ($q, $id) => $q->where('doctor_id', $id))
            ->when($this->siteId, fn ($q, $id) => $q->where('site_id', $id))
            ->orderBy('starts_at')->get();
    }

    /** @return Result */
    private function appointments(): array
    {
        $all = $this->query();
        $count = fn (AppointmentStatus $status) => $all->where('status', $status)->count();

        return [
            'title' => 'Citas',
            'columns' => ['Fecha', 'Hora', 'Paciente', 'Documento', 'Teléfono', 'Médico', 'Servicio', 'Sede', 'Estado'],
            'rows' => array_values($all->toBase()->map(function (Appointment $a) {
                $start = $a->starts_at->setTimezone(config('app.clinic_timezone'));

                return [
                    $start->format('d/m/Y'),
                    $start->format('H:i'),
                    $a->patient->first_name.' '.$a->patient->last_name,
                    $a->patient->document_type.' '.$a->patient->document_number,
                    (string) $a->patient->phone,
                    $a->doctor->user->name,
                    $a->service->name,
                    $a->site->name,
                    self::STATUS[$a->status->value],
                ];
            })->all()),
            'stats' => $this->stats([
                'Citas' => $all->count(),
                'Atendidas' => $count(AppointmentStatus::Attended),
                'Ausentes' => $count(AppointmentStatus::NoShow),
                'Canceladas' => $count(AppointmentStatus::Cancelled),
            ]),
            'chart' => [
                'title' => 'Citas por estado',
                'bars' => array_map(fn (AppointmentStatus $s) => $this->bar(self::STATUS[$s->value], $count($s)), AppointmentStatus::cases()),
            ],
        ];
    }

    /** @return Result */
    private function absences(): array
    {
        // Solo citas ya resueltas: las pendientes todavía no dicen nada.
        $closed = $this->query()->whereIn('status', [AppointmentStatus::Attended, AppointmentStatus::NoShow, AppointmentStatus::Cancelled]);
        $is = fn (AppointmentStatus $status) => fn (Appointment $a) => $a->status === $status;
        $percent = fn (int $part, int $total) => $total === 0 ? 0 : (int) round($part * 100 / $total);

        $rows = array_values($closed->toBase()
            ->groupBy(fn (Appointment $a) => $a->doctor->user->name.'|'.$a->service->name)
            ->sortKeys()
            ->map(function ($group, string $key) use ($is, $percent) {
                [$doctor, $service] = explode('|', $key);
                $absent = $group->filter($is(AppointmentStatus::NoShow))->count();
                $cancelled = $group->filter($is(AppointmentStatus::Cancelled));
                $reasons = $cancelled->countBy(fn (Appointment $a) => (string) $a->getAttribute('cancel_reason'))
                    ->map(fn (int $n, string $reason) => "$reason ($n)")->implode('; ');

                return [
                    $doctor, $service, $group->count(),
                    $absent, $percent($absent, $group->count()).' %',
                    $cancelled->count(), $percent($cancelled->count(), $group->count()).' %',
                    $reasons,
                ];
            })->all());

        $noShows = $closed->filter($is(AppointmentStatus::NoShow))->count();
        $cancelled = $closed->filter($is(AppointmentStatus::Cancelled))->count();

        return [
            'title' => 'Inasistencias',
            'columns' => ['Médico', 'Servicio', 'Citas cerradas', 'Ausentes', '% ausentes', 'Canceladas', '% canceladas', 'Motivos de cancelación'],
            'rows' => $rows,
            'stats' => $this->stats([
                'Citas cerradas' => $closed->count(),
                'Atendidas' => $closed->filter($is(AppointmentStatus::Attended))->count(),
                'Ausentes' => $percent($noShows, $closed->count()).' %',
                'Canceladas' => $percent($cancelled, $closed->count()).' %',
            ]),
            'chart' => [
                'title' => 'Porcentaje de ausentes por servicio',
                'bars' => array_values($closed->toBase()->groupBy(fn (Appointment $a) => $a->service->name)
                    ->map(function ($group, string $service) use ($is, $percent) {
                        $value = $percent($group->filter($is(AppointmentStatus::NoShow))->count(), $group->count());

                        return $this->bar($service, $value, "$value %");
                    })->sortByDesc('value')->all()),
            ],
        ];
    }

    /** @return Result */
    private function occupancy(): array
    {
        $doctors = Doctor::with(['user', 'workSchedules'])
            ->when($this->doctorId, fn ($q, $id) => $q->whereKey($id))
            ->get()->sortBy('user.name');
        $appointments = $this->query()->where('status', '!=', AppointmentStatus::Cancelled);
        $blocks = TimeBlock::where('starts_at', '<', $this->to->addDay()->utc())->where('ends_at', '>', $this->from->utc())->get();

        $rows = $bars = [];
        $totalAvailable = $totalBooked = 0;

        foreach ($doctors as $doctor) {
            // Índice 0: mañana (antes de las 12:00). Índice 1: tarde.
            $available = $booked = [0, 0];

            for ($day = $this->from; $day <= $this->to; $day = $day->addDay()) {
                $schedules = $doctor->workSchedules->where('weekday', $day->dayOfWeek)
                    ->when($this->siteId, fn ($c, $id) => $c->where('site_id', $id));

                foreach ($schedules as $schedule) {
                    $window = [DayAvailability::minutes($schedule->start_time), DayAvailability::minutes($schedule->end_time)];

                    // Minutos de la franja que caen dentro de algún bloqueo, sin contarlos dos veces.
                    $blocked = [];
                    foreach ($blocks as $block) {
                        if (($block->getAttribute('doctor_id') ?? $doctor->getKey()) == $doctor->getKey()
                            && ($block->getAttribute('site_id') ?? $schedule->site_id) == $schedule->site_id) {
                            $blocked[] = [(int) $day->diffInMinutes($block->starts_at), (int) $day->diffInMinutes($block->ends_at)];
                        }
                    }
                    sort($blocked);

                    foreach ([[0, 720], [720, 1440]] as $half => [$low, $high]) {
                        $start = max($window[0], $low);
                        $end = min($window[1], $high);

                        if ($start >= $end) {
                            continue;
                        }

                        $free = $end - $start;
                        $cursor = $start;
                        foreach ($blocked as [$a, $b]) {
                            $overlap = min($b, $end) - max($a, $cursor);
                            if ($overlap > 0) {
                                $free -= $overlap;
                                $cursor = min($b, $end);
                            }
                        }
                        $available[$half] += $free;
                    }
                }
            }

            foreach ($appointments->where('doctor_id', $doctor->getKey()) as $a) {
                $start = $a->starts_at->setTimezone(config('app.clinic_timezone'));
                $booked[$start->hour < 12 ? 0 : 1] += (int) $a->starts_at->diffInMinutes($a->ends_at);
            }

            if (array_sum($available) === 0 && array_sum($booked) === 0) {
                continue;
            }

            $rate = fn (int $used, int $total) => $total === 0 ? 0 : (int) round($used * 100 / $total);
            $overall = $rate(array_sum($booked), array_sum($available));

            $rows[] = [
                $doctor->user->name,
                $this->hours(array_sum($available)),
                $this->hours(array_sum($booked)),
                "$overall %",
                $available[0] === 0 ? '—' : $rate($booked[0], $available[0]).' %',
                $available[1] === 0 ? '—' : $rate($booked[1], $available[1]).' %',
            ];
            $bars[] = $this->bar($doctor->user->name, $overall, "$overall %");
            $totalAvailable += array_sum($available);
            $totalBooked += array_sum($booked);
        }

        return [
            'title' => 'Ocupación',
            'columns' => ['Médico', 'Horas disponibles', 'Horas agendadas', 'Ocupación', 'Mañana', 'Tarde'],
            'rows' => $rows,
            'stats' => $this->stats([
                'Horas disponibles' => $this->hours($totalAvailable),
                'Horas agendadas' => $this->hours($totalBooked),
                'Horas libres' => $this->hours(max(0, $totalAvailable - $totalBooked)),
                'Ocupación' => ($totalAvailable === 0 ? 0 : (int) round($totalBooked * 100 / $totalAvailable)).' %',
            ]),
            'chart' => ['title' => 'Ocupación por médico', 'bars' => $bars],
        ];
    }

    /** @return Result */
    private function income(): array
    {
        $attended = $this->query()->where('status', AppointmentStatus::Attended);
        $groups = $attended->toBase()->groupBy(fn (Appointment $a) => $a->service->name)
            ->map(fn ($group) => [
                'count' => $group->count(),
                'price' => (int) $group->first()?->service->getAttribute('price'),
            ])
            ->sortByDesc(fn (array $g) => $g['count'] * $g['price']);

        $total = (int) $groups->sum(fn (array $g) => $g['count'] * $g['price']);
        $unpriced = (int) $groups->where('price', 0)->sum('count');

        return [
            'title' => 'Ingresos estimados',
            'columns' => ['Servicio', 'Citas atendidas', 'Precio actual (COP)', 'Total estimado (COP)'],
            'rows' => array_values($groups->map(fn (array $g, string $name) => [$name, $g['count'], $g['price'], $g['count'] * $g['price']])->all()),
            'stats' => $this->stats([
                'Total estimado' => $this->money($total),
                'Citas atendidas' => $attended->count(),
                'Promedio por cita' => $this->money($attended->count() === 0 ? 0 : (int) round($total / $attended->count())),
                'Citas sin precio' => $unpriced,
            ]),
            'chart' => [
                'title' => 'Total estimado por servicio',
                'bars' => array_values($groups->map(fn (array $g, string $name) => $this->bar($name, $g['count'] * $g['price'], $this->money($g['count'] * $g['price'])))->all()),
            ],
        ];
    }

    /**
     * @param  array<string, string|int>  $values
     * @return list<array{label: string, value: string}>
     */
    private function stats(array $values): array
    {
        return array_map(fn (string $label, string|int $value) => ['label' => $label, 'value' => (string) $value], array_keys($values), array_values($values));
    }

    /** @return array{label: string, value: int, text: string} */
    private function bar(string $label, int $value, ?string $text = null): array
    {
        return ['label' => $label, 'value' => $value, 'text' => $text ?? (string) $value];
    }

    private function hours(int $minutes): string
    {
        return rtrim(rtrim(number_format($minutes / 60, 1, ',', '.'), '0'), ',').' h';
    }

    private function money(int $amount): string
    {
        return '$ '.number_format($amount, 0, ',', '.');
    }
}
