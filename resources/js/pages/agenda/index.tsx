import { Head, router } from '@inertiajs/react';
import {
    Calendar,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    Plus,
    TriangleAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import DatePicker from '@/components/date-picker';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index } from '@/routes/agenda';
import { AppointmentDialog } from './appointment-dialog';
import { BookingDialog } from './booking-dialog';
import type { Booking } from './booking-dialog';
import { statuses, time } from './types';
import type { Appointment, Column, Doctor } from './types';

type Props = {
    date: string;
    today: string;
    now: number;
    siteId: number | null;
    sites: { id: number; name: string }[];
    columns: Column[];
    doctors: Doctor[];
};

const PX = 2; // alto en píxeles de cada minuto

const shift = (date: string, days: number) => {
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);

    return d.toISOString().slice(0, 10);
};

export default function Agenda({
    date,
    today,
    now,
    siteId,
    sites,
    columns,
    doctors,
}: Props) {
    const [booking, setBooking] = useState<Booking | null>(null);
    const [selected, setSelected] = useState<Appointment | null>(null);
    const [doctorFilter, setDoctorFilter] = useState('all');
    const [specialty, setSpecialty] = useState('all');

    // La hora la manda el servidor; aquí solo avanza mientras la página sigue abierta.
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        const start = Date.now();
        const id = setInterval(
            () => setElapsed(Math.floor((Date.now() - start) / 60000)),
            15000,
        );

        return () => clearInterval(id);
    }, [now]);

    const clock = now + elapsed;

    const visible = columns.filter(
        (c) =>
            (doctorFilter === 'all' || String(c.id) === doctorFilter) &&
            (specialty === 'all' || c.specialty === specialty),
    );
    const all = visible.flatMap((c) => c.appointments);
    // Desde este minuto se puede agendar (igual que en el servidor).
    const cutoff =
        date < today ? 1440 : date === today ? Math.floor(clock / 15) * 15 : 0;
    // Cada hueco se parte en lo que ya pasó y lo que aún se puede usar.
    const slots = (gaps: [number, number][]) =>
        gaps
            .flatMap(([a, b]) => [
                { start: a, end: Math.min(b, cutoff), past: true },
                { start: Math.max(a, cutoff), end: b, past: false },
            ])
            .filter((s) => s.end - s.start >= 15);
    const ranges = visible.flatMap((c) => [
        ...c.windows,
        ...c.appointments.map((a) => [a.start, a.end]),
    ]);
    // Hoy la rejilla se estira hasta la hora actual (entre 6:00 y 21:00) para mostrar la línea.
    const current =
        date === today && clock >= 360 && clock <= 1260 ? clock : null;
    const points = [
        ...ranges.flatMap((r) => [r[0], r[1]]),
        ...(current === null ? [] : [current]),
    ];
    const from = Math.floor(Math.min(...points) / 60) * 60;
    const to = Math.ceil((Math.max(...points) + 1) / 60) * 60;

    const go = (day: string, site = siteId) =>
        router.get(
            index.url(),
            { date: day, ...(site && { site }) },
            { preserveState: true, preserveScroll: true },
        );

    const kpis = [
        ['Citas', Calendar, all.length],
        ['Atendidas', Check, all.filter((a) => a.status === 'attended').length],
        [
            'Confirmadas',
            Check,
            all.filter((a) => a.status === 'confirmed').length,
        ],
        [
            'Libres',
            Clock,
            visible.flatMap((c) => slots(c.gaps)).filter((s) => !s.past).length,
        ],
        [
            'Ausentes',
            TriangleAlert,
            all.filter((a) => a.status === 'no_show').length,
        ],
    ] as const;

    const title = new Intl.DateTimeFormat('es-CO', {
        timeZone: 'UTC',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    }).format(new Date(`${date}T12:00:00Z`));

    return (
        <>
            <Head title="Agenda" />

            <div className="p-4 md:p-6">
                <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                    {/* Ancho fijo: el largo de la fecha no debe mover los botones. */}
                    <div className="w-72 [&>header]:mb-0">
                        <Heading
                            title={
                                title.charAt(0).toUpperCase() + title.slice(1)
                            }
                            description={
                                sites.find((s) => s.id === siteId)?.name ??
                                'Sin sedes activas'
                            }
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Día anterior"
                            onClick={() => go(shift(date, -1))}
                        >
                            <ChevronLeft />
                        </Button>
                        <Button variant="outline" onClick={() => go(today)}>
                            Hoy
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Día siguiente"
                            onClick={() => go(shift(date, 1))}
                        >
                            <ChevronRight />
                        </Button>
                        <DatePicker
                            label="Ir a la fecha"
                            className="w-44"
                            value={date}
                            onChange={go}
                        />
                        {siteId && (
                            // En días pasados se oculta sin soltar su espacio.
                            <Button
                                className={date < today ? 'invisible' : ''}
                                onClick={() => setBooking({})}
                            >
                                <Plus /> Nueva cita
                            </Button>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {sites.length > 1 && (
                        <Filter
                            label="Sede"
                            value={String(siteId)}
                            onChange={(v) => go(date, Number(v))}
                            options={sites.map((s) => [String(s.id), s.name])}
                        />
                    )}
                    <Filter
                        label="Profesional"
                        value={doctorFilter}
                        onChange={setDoctorFilter}
                        options={[
                            ['all', 'Todos los profesionales'],
                            ...columns.map((c): [string, string] => [
                                String(c.id),
                                c.name,
                            ]),
                        ]}
                    />
                    <Filter
                        label="Especialidad"
                        value={specialty}
                        onChange={setSpecialty}
                        options={[
                            ['all', 'Todas las especialidades'],
                            ...[
                                ...new Set(columns.map((c) => c.specialty)),
                            ].map((s): [string, string] => [s, s]),
                        ]}
                    />
                </div>

                <ul className="my-3 flex flex-wrap gap-2">
                    {kpis.map(([label, Icon, value]) => (
                        <li
                            key={label}
                            className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-0.5 text-sm text-muted-foreground"
                        >
                            <Icon
                                aria-hidden="true"
                                className="size-4 text-primary"
                            />
                            <b className="text-foreground">{value}</b>
                            {label}
                        </li>
                    ))}
                </ul>

                {ranges.length === 0 ? (
                    <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                        Nadie atiende este día con esos filtros.
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-xl border bg-card p-3">
                        <div className="flex min-w-fit gap-2">
                            <div
                                aria-hidden="true"
                                className="relative w-12 shrink-0 pt-12 text-xs text-muted-foreground"
                            >
                                {current !== null && (
                                    <span
                                        className="absolute right-0 z-10 -translate-y-1/2 rounded bg-card px-1 font-semibold text-[#d4625a]"
                                        style={{
                                            top: 48 + (current - from) * PX,
                                        }}
                                    >
                                        {time(current)}
                                    </span>
                                )}
                                {Array.from(
                                    { length: (to - from) / 60 },
                                    (_, i) => (
                                        <div
                                            key={i}
                                            style={{ height: 60 * PX }}
                                        >
                                            {time(from + i * 60)}
                                        </div>
                                    ),
                                )}
                            </div>

                            {visible.map((column, n) => (
                                <section
                                    key={column.id}
                                    aria-label={column.name}
                                    className="min-w-44 flex-1"
                                >
                                    <h2 className="h-12 text-center leading-tight">
                                        <span className="block font-semibold">
                                            {column.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {column.specialty}
                                        </span>
                                    </h2>
                                    <div
                                        className="relative rounded-lg bg-muted/50"
                                        style={{ height: (to - from) * PX }}
                                    >
                                        {current !== null && (
                                            <div
                                                aria-hidden="true"
                                                className={`pointer-events-none absolute -inset-x-1 z-[5] h-px bg-[#e8837a] ${n === 0 ? 'before:absolute before:-top-[3px] before:left-0 before:size-[7px] before:rounded-full before:bg-[#e8837a]' : ''}`}
                                                style={{
                                                    top: (current - from) * PX,
                                                }}
                                            />
                                        )}
                                        {slots(column.gaps).map(
                                            ({ start, end, past }) => (
                                                <button
                                                    key={start}
                                                    type="button"
                                                    disabled={past}
                                                    onClick={() =>
                                                        setBooking({
                                                            doctorId: column.id,
                                                            start,
                                                        })
                                                    }
                                                    className="absolute inset-x-1 cursor-pointer overflow-hidden rounded-lg border border-dashed border-primary/40 bg-primary/5 px-2 text-left text-xs text-primary hover:bg-primary/10 disabled:cursor-default disabled:border-border disabled:bg-transparent disabled:text-muted-foreground/60"
                                                    style={{
                                                        top:
                                                            (start - from) *
                                                                PX +
                                                            2,
                                                        height:
                                                            (end - start) * PX -
                                                            4,
                                                    }}
                                                >
                                                    {past ? '' : '+ '}Libre{' '}
                                                    {time(start)}
                                                </button>
                                            ),
                                        )}
                                        {column.appointments.map((a) => {
                                            const status = statuses[a.status];
                                            const Icon = status.icon;

                                            return (
                                                <button
                                                    key={a.id}
                                                    type="button"
                                                    onClick={() =>
                                                        setSelected(a)
                                                    }
                                                    aria-label={`${a.patient}, ${time(a.start)}, ${status.label}`}
                                                    className={`absolute inset-x-1 z-10 flex cursor-pointer items-start gap-2 overflow-hidden rounded-xl px-2 py-0.5 text-left text-sm leading-tight ${status.color}`}
                                                    style={{
                                                        top:
                                                            (a.start - from) *
                                                                PX +
                                                            2,
                                                        height:
                                                            (a.end - a.start) *
                                                                PX -
                                                            4,
                                                    }}
                                                >
                                                    <span className="min-w-0 flex-1">
                                                        <b className="block truncate">
                                                            {a.patient}
                                                        </b>
                                                        {a.end - a.start >=
                                                            20 && (
                                                            <span className="block truncate text-xs opacity-85">
                                                                {a.service} ·{' '}
                                                                {time(a.start)}
                                                            </span>
                                                        )}
                                                    </span>
                                                    <Icon className="mt-0.5 size-4 shrink-0" />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </section>
                            ))}
                        </div>
                    </div>
                )}

                <ul
                    aria-label="Significado de los colores"
                    className="mt-3 flex flex-wrap gap-2"
                >
                    {Object.values(statuses).map(
                        ({ label, icon: Icon, color }) => (
                            <li
                                key={label}
                                className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${color}`}
                            >
                                <Icon aria-hidden="true" className="size-3.5" />
                                {label}
                            </li>
                        ),
                    )}
                    <li className="flex items-center gap-1.5 rounded-full border border-dashed border-primary/40 px-3 py-0.5 text-xs font-semibold text-primary">
                        Libre
                    </li>
                </ul>
            </div>

            {selected && (
                <AppointmentDialog
                    appointment={selected}
                    isToday={date === today}
                    started={
                        date < today ||
                        (date === today && selected.start <= clock)
                    }
                    onReschedule={() => {
                        setBooking({ appointment: selected });
                        setSelected(null);
                    }}
                    onClose={() => setSelected(null)}
                />
            )}
            {booking && siteId && (
                <BookingDialog
                    booking={booking}
                    doctors={doctors}
                    sites={sites}
                    siteId={siteId}
                    date={date}
                    onClose={() => setBooking(null)}
                />
            )}
        </>
    );
}

function Filter({
    label,
    value,
    onChange,
    options,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: [string, string][];
}) {
    return (
        <Select value={value} onValueChange={onChange}>
            <SelectTrigger className="w-56 bg-card" aria-label={label}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {options.map(([id, name]) => (
                    <SelectItem key={id} value={id}>
                        {name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

Agenda.layout = {
    breadcrumbs: [{ title: 'Agenda', href: index() }],
};
