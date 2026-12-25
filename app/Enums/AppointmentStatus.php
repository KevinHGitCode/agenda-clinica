<?php

namespace App\Enums;

enum AppointmentStatus: string
{
    case Scheduled = 'scheduled';
    case Confirmed = 'confirmed';
    /** "En sala": recepción confirmó que el paciente llegó. */
    case Arrived = 'arrived';
    case Attended = 'attended';
    case NoShow = 'no_show';
    case Cancelled = 'cancelled';

    /** Todavía esperan atención. */
    public const PENDING = [self::Scheduled, self::Confirmed, self::Arrived];

    /** @return list<self> Estados a los que se puede pasar desde este. */
    public function next(): array
    {
        return match ($this) {
            self::Scheduled => [self::Confirmed, self::Arrived, self::Attended, self::NoShow, self::Cancelled],
            self::Confirmed => [self::Arrived, self::Attended, self::NoShow, self::Cancelled],
            self::Arrived => [self::Confirmed, self::Attended, self::NoShow, self::Cancelled],
            // Llegó tarde o se marcó por error.
            self::NoShow => [self::Attended],
            // Ya hubo consulta: no se puede deshacer.
            self::Attended, self::Cancelled => [],
        };
    }
}
