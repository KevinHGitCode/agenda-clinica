import { Head, router, usePage } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
    const canManage = usePage().props.auth.user.role !== 'doctor';
    const [booking, setBooking] = useState<Booking | null>(null);
    const [selected, setSelected] = useState<Appointment | null>(null);
    const [doctorFilter, setDoctorFilter] = useState('all');
    const [specialty, setSpecialty] = useState('all');

    const visible = columns.filter(
        (c) =>
            (doctorFilter === 'all' || String(c.id) === doctorFilter) &&
            (specialty === 'all' || c.specialty === specialty),
    );
    const all = visible.flatMap((c) => c.appointments);
    const ranges = visible.flatMap((c) => [
        ...c.windows,
        ...c.appointments.map((a) => [a.start, a.end]),
    ]);
    const from = Math.floor(Math.min(...ranges.map((r) => r[0])) / 60) * 60;
    const to = Math.ceil(Math.max(...ranges.map((r) => r[1])) / 60) * 60;

    const go = (day: string, site = siteId) =>
        router.get(
            index.url(),
            { date: day, ...(site && { site }) },
            { preserveState: true, preserveScroll: true },
        );

    const kpis = [
        ['Citas', all.length],
        ['Atendidas', all.filter((a) => a.status === 'attended').length],
        ['Confirmadas', all.filter((a) => a.status === 'confirmed').length],
        ['Libres', visible.flatMap((c) => c.gaps).length],
        ['Ausentes', all.filter((a) => a.status === 'no_show').length],
    ];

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
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title={title.charAt(0).toUpperCase() + title.slice(1)}
                        description={
                            sites.find((s) => s.id === siteId)?.name ??
                            'Sin sedes activas'
                        }
                    />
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
                        <Input
                            type="date"
                            aria-label="Ir a la fecha"
                            className="w-40 bg-card"
                            value={date}
                            onChange={(e) =>
                                e.target.value && go(e.target.value)
                            }
                        />
                        {canManage && siteId && date >= today && (
                            <Button onClick={() => setBooking({})}>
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
                    {canManage && (
                        <>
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
                                        ...new Set(
                                            columns.map((c) => c.specialty),
                                        ),
                                    ].map((s): [string, string] => [s, s]),
                                ]}
                            />
                        </>
                    )}
                </div>

                <ul className="my-3 flex flex-wrap gap-2">
                    {kpis.map(([label, value]) => (
                        <li
                            key={label}
                            className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-0.5 text-sm text-muted-foreground"
                        >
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
                                className="w-12 shrink-0 pt-12 text-xs text-muted-foreground"
                            >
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

                            {visible.map((column) => (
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
                                        {date === today &&
                                            now >= from &&
                                            now <= to && (
                                                <div
                                                    aria-hidden="true"
                                                    className="absolute inset-x-0 h-px bg-[#e8837a]"
                                                    style={{
                                                        top: (now - from) * PX,
                                                    }}
                                                />
                                            )}
                                        {column.gaps
                                            .filter(([a, b]) => b - a >= 15)
                                            .map(([start, end]) => (
                                                <button
                                                    key={start}
                                                    type="button"
                                                    disabled={!canManage}
                                                    onClick={() =>
                                                        setBooking({
                                                            doctorId: column.id,
                                                            start,
                                                        })
                                                    }
                                                    className="absolute inset-x-1 z-10 rounded-lg border border-dashed border-primary/40 bg-primary/5 px-2 text-left text-xs text-primary enabled:cursor-pointer enabled:hover:bg-primary/10"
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
                                                    {canManage ? '+ ' : ''}
                                                    Libre {time(start)}
                                                </button>
                                            ))}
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
            </div>

            {selected && (
                <AppointmentDialog
                    appointment={selected}
                    canManage={canManage}
                    started={
                        date < today ||
                        (date === today && selected.start <= now)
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
