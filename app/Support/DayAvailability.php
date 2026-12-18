<?php

namespace App\Support;

use App\Enums\AppointmentStatus;
use App\Models\Doctor;
use App\Models\Site;
use App\Models\TimeBlock;
use Carbon\CarbonImmutable;

/**
 * Disponibilidad de un médico en una sede durante un día. Todo en minutos
 * desde la medianoche de la clínica (480 = 8:00).
 */
class DayAvailability
{
    /** @var list<array{int, int}> */
    public readonly array $windows;

    /** @var list<array{int, int}> */
    private array $appointments;

    /** @var list<array{int, int}> */
    private array $blocks;

    /** @param CarbonImmutable $day Medianoche local */
    public function __construct(Doctor $doctor, Site $site, private CarbonImmutable $day, ?int $ignoreAppointment = null)
    {
        $from = $day->utc();
        $to = $day->addDay()->utc();
        $windows = $appointments = $blocks = [];

        foreach ($doctor->workSchedules()->where('site_id', $site->id)->where('weekday', $day->dayOfWeek)->orderBy('start_time')->get() as $schedule) {
            $windows[] = [self::minutes($schedule->start_time), self::minutes($schedule->end_time)];
        }

        // Las citas cuentan en cualquier sede: el médico no puede estar en dos.
        $query = $doctor->appointments()->whereNot('status', AppointmentStatus::Cancelled)
            ->where('starts_at', '<', $to)->where('ends_at', '>', $from)
            ->when($ignoreAppointment, fn ($q, $id) => $q->whereKeyNot($id));

        foreach ($query->get() as $appointment) {
            $appointments[] = [$this->offset($appointment->starts_at), $this->offset($appointment->ends_at)];
        }

        $query = TimeBlock::where('starts_at', '<', $to)->where('ends_at', '>', $from)
            ->where(fn ($q) => $q->whereNull('doctor_id')->orWhere('doctor_id', $doctor->id))
            ->where(fn ($q) => $q->whereNull('site_id')->orWhere('site_id', $site->id));

        foreach ($query->get() as $block) {
            $blocks[] = [$this->offset($block->starts_at), $this->offset($block->ends_at)];
        }

        $this->windows = $windows;
        $this->appointments = $appointments;
        $this->blocks = $blocks;
    }

    public static function minutes(string $time): int
    {
        return (int) substr($time, 0, 2) * 60 + (int) substr($time, 3, 2);
    }

    public static function time(int $minutes): string
    {
        return sprintf('%02d:%02d', intdiv($minutes, 60), $minutes % 60);
    }

    /** Motivo por el que no se puede agendar en ese rango, o null si está libre. */
    public function problem(int $start, int $end): ?string
    {
        if (! array_any($this->windows, fn (array $w) => $start >= $w[0] && $end <= $w[1])) {
            return 'El médico no atiende en esa sede a esa hora.';
        }

        foreach ($this->appointments as [$from, $to]) {
            if ($from < $end && $to > $start) {
                return 'El médico ya tiene una cita de '.self::time($from).' a '.self::time($to).'.';
            }
        }

        if (array_any($this->blocks, fn (array $b) => $b[0] < $end && $b[1] > $start)) {
            return 'La agenda está bloqueada en ese horario.';
        }

        return null;
    }

    /** Minuto desde el que aún se puede agendar: el cuarto de hora en curso. */
    public function cutoff(): int
    {
        return intdiv($this->offset(CarbonImmutable::now()), 15) * 15;
    }

    /** @return list<array{int, int}> Huecos libres dentro del horario. */
    public function gaps(): array
    {
        $busy = [...$this->appointments, ...$this->blocks];
        sort($busy);
        $gaps = [];

        foreach ($this->windows as [$cursor, $close]) {
            foreach ($busy as [$from, $to]) {
                if ($to <= $cursor || $from >= $close) {
                    continue;
                }
                if ($from > $cursor) {
                    $gaps[] = [$cursor, $from];
                }
                $cursor = $to;
            }
            if ($cursor < $close) {
                $gaps[] = [$cursor, $close];
            }
        }

        return $gaps;
    }

    /** @return list<string> Horas de inicio (cada 15 min) no pasadas donde cabe la duración. */
    public function freeStarts(int $duration): array
    {
        $starts = [];

        foreach ($this->gaps() as [$from, $to]) {
            for ($t = (int) ceil(max($from, $this->cutoff()) / 15) * 15; $t + $duration <= $to; $t += 15) {
                $starts[] = self::time($t);
            }
        }

        return $starts;
    }

    private function offset(CarbonImmutable $moment): int
    {
        return max(0, min(1440, (int) $this->day->diffInMinutes($moment)));
    }
}
