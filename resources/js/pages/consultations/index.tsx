import { Head, Link, router, usePoll } from '@inertiajs/react';
import { History, Stethoscope, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import AppointmentController from '@/actions/App/Http/Controllers/AppointmentController';
import DatePicker from '@/components/date-picker';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { statuses } from '@/pages/agenda/types';
import { index, show as attend } from '@/routes/consultations';
import { isPending, PatientHeader, StatusBadge } from './patient';
import type { Detail, Item } from './patient';

type Props = {
    date: string;
    today: string;
    appointments: Item[];
    current: Detail | null;
};

export default function Consultations({
    date,
    today,
    appointments,
    current,
}: Props) {
    // Las llegadas las marca recepción: se refrescan solas.
    usePoll(30000, { only: ['appointments'] });

    // Primero quien ya está en sala; si no, el siguiente por hora.
    const next =
        date === today
            ? (appointments.find((a) => a.status === 'arrived') ??
              appointments.find((a) => isPending(a.status)))
            : undefined;

    const open = (day: string, appointment?: number) =>
        router.get(
            index.url(),
            { date: day, ...(appointment && { appointment }) },
            { preserveScroll: true, preserveState: true },
        );

    const [onlyPending, setOnlyPending] = useState(true);
    const list = onlyPending
        ? appointments.filter((a) => isPending(a.status))
        : appointments;

    const waiting = appointments.filter((a) => a.status === 'arrived').length;
    const pending = appointments.filter((a) => isPending(a.status)).length;

    return (
        <>
            <Head title="Consulta externa" />

            <div className="p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Consulta externa"
                        description={`En sala: ${waiting} · Por atender: ${pending}`}
                    />
                    <div className="flex gap-2">
                        {date !== today && (
                            <Button
                                variant="outline"
                                onClick={() => open(today)}
                            >
                                Hoy
                            </Button>
                        )}
                        <DatePicker
                            label="Fecha"
                            className="w-44"
                            value={date}
                            onChange={(day) => open(day)}
                        />
                    </div>
                </div>

                <div className="max-w-3xl">
                    <div className="space-y-3">
                        <div
                            role="group"
                            aria-label="Filtrar pacientes"
                            className="flex gap-2"
                        >
                            {[true, false].map((value) => (
                                <Button
                                    key={String(value)}
                                    size="sm"
                                    variant={
                                        onlyPending === value
                                            ? 'default'
                                            : 'outline'
                                    }
                                    aria-pressed={onlyPending === value}
                                    onClick={() => setOnlyPending(value)}
                                >
                                    {value ? 'Pendientes' : 'Todos'}
                                </Button>
                            ))}
                        </div>
                        <ol className="divide-y overflow-hidden rounded-xl border bg-card">
                            {list.length === 0 && (
                                <li className="p-8 text-center text-muted-foreground">
                                    {appointments.length === 0
                                        ? 'No hay pacientes para este día.'
                                        : 'No quedan pendientes.'}
                                </li>
                            )}
                            {list.map((a) => (
                                <li key={a.id}>
                                    <button
                                        type="button"
                                        onClick={() => open(date, a.id)}
                                        aria-current={current?.id === a.id}
                                        className={`flex w-full cursor-pointer items-center gap-3 border-l-4 p-3 text-left hover:bg-accent aria-[current=true]:bg-accent ${next?.id === a.id ? 'border-l-primary' : 'border-l-transparent'}`}
                                    >
                                        <b className="w-12 shrink-0">
                                            {a.time}
                                        </b>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-medium">
                                                {a.patient}
                                            </span>
                                            <span className="block truncate text-sm text-muted-foreground">
                                                {next?.id === a.id &&
                                                    'Sigue · '}
                                                {a.service}
                                            </span>
                                        </span>
                                        <StatusBadge status={a.status} />
                                    </button>
                                </li>
                            ))}
                        </ol>
                    </div>

                    <PatientDialog
                        current={current}
                        onClose={() => open(date)}
                    />
                </div>
            </div>
        </>
    );
}

function PatientDialog({
    current,
    onClose,
}: {
    current: Detail | null;
    onClose: () => void;
}) {
    return (
        <Dialog
            open={current !== null}
            onOpenChange={(value) => !value && onClose()}
        >
            <DialogContent
                aria-describedby={undefined}
                className="max-h-[90vh] overflow-y-auto"
            >
                {current && <PatientCard current={current} />}
            </DialogContent>
        </Dialog>
    );
}

function PatientCard({ current }: { current: Detail }) {
    const open = isPending(current.status) && current.can_be_seen;

    return (
        <div className="min-w-0 space-y-4">
            <DialogTitle className="sr-only">
                Ficha de {current.patient}
            </DialogTitle>
            <div className="pt-4">
                <PatientHeader current={current} />
            </div>

            {isPending(current.status) && !current.can_be_seen && (
                <p className="text-sm text-muted-foreground">
                    Podrás atender esta cita a su hora o cuando recepción marque
                    la llegada.
                </p>
            )}

            <div className="flex flex-wrap gap-2">
                <Button asChild variant={open ? 'default' : 'outline'}>
                    <Link href={attend(current.id)}>
                        {open ? (
                            <>
                                <Stethoscope /> Atender
                            </>
                        ) : (
                            <>
                                <History /> Ver historial
                            </>
                        )}
                    </Link>
                </Button>
                {open && (
                    <Button
                        variant="outline"
                        className={`${statuses.no_show.color} hover:brightness-95`}
                        onClick={() =>
                            router.patch(
                                AppointmentController.status.url(current.id),
                                { status: 'no_show' },
                                {
                                    preserveScroll: true,
                                    onError: (errors) =>
                                        toast.error(Object.values(errors)[0]),
                                },
                            )
                        }
                    >
                        <TriangleAlert /> No asistió
                    </Button>
                )}
            </div>
        </div>
    );
}

Consultations.layout = {
    breadcrumbs: [{ title: 'Consulta externa', href: index() }],
};
