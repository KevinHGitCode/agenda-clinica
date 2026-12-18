import { router } from '@inertiajs/react';
import {
    CalendarClock,
    Check,
    CheckCheck,
    TriangleAlert,
    UserCheck,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AppointmentController from '@/actions/App/Http/Controllers/AppointmentController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { show } from '@/routes/patients';
import { getJson } from './booking-dialog';
import { statuses, time } from './types';
import type { Appointment } from './types';

// Cada acción usa el color del estado al que lleva, como en la agenda.
const action = (status: keyof typeof statuses) =>
    `${statuses[status].color} hover:brightness-95`;

type PatientData = {
    patient: {
        document_type: string;
        document_number: string;
        age: number | null;
        phone: string | null;
        email: string | null;
    };
    appointments: {
        id: number;
        starts_at: string;
        service: string;
        doctor: string;
        status: keyof typeof statuses | 'cancelled';
    }[];
};

const day = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

function PatientRecord({ id }: { id: number }) {
    const [record, setRecord] = useState<PatientData | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const abort = new AbortController();

        getJson<PatientData>(show.url(id), abort.signal)
            .then(setRecord)
            .catch(() => !abort.signal.aborted && setFailed(true));

        return () => abort.abort();
    }, [id]);

    if (!record) {
        return (
            <p role="status" className="text-sm text-muted-foreground">
                {failed ? 'No se pudo cargar la ficha.' : 'Cargando ficha…'}
            </p>
        );
    }

    const { patient, appointments } = record;

    return (
        <section
            aria-label="Ficha del paciente"
            className="min-w-0 space-y-3 rounded-lg border p-3 text-sm"
        >
            <dl className="grid grid-cols-2 gap-3">
                {[
                    [
                        'Documento',
                        `${patient.document_type} ${patient.document_number}`,
                    ],
                    ['Edad', patient.age !== null && `${patient.age} años`],
                    ['Teléfono', patient.phone],
                    ['Correo', patient.email],
                ].map(([label, value]) => (
                    <div key={String(label)} className="min-w-0">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="break-words">
                            {value || 'Sin registrar'}
                        </dd>
                    </div>
                ))}
            </dl>

            <div>
                <h3 className="mb-1 font-medium">Citas del paciente</h3>
                <ul className="max-h-32 divide-y overflow-y-auto">
                    {appointments.map((a) => (
                        <li
                            key={a.id}
                            className="flex items-center justify-between gap-2 py-1.5"
                        >
                            <span className="min-w-0">
                                {day.format(new Date(a.starts_at))} ·{' '}
                                {a.service}
                                <span className="block text-muted-foreground">
                                    {a.doctor}
                                </span>
                            </span>
                            <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${a.status === 'cancelled' ? 'bg-muted text-muted-foreground' : statuses[a.status].color}`}
                            >
                                {a.status === 'cancelled'
                                    ? 'Cancelada'
                                    : statuses[a.status].label}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

/** Lo que se ofrece aquí es comodidad: el servidor vuelve a validar. */
export function AppointmentDialog({
    appointment,
    isToday,
    started,
    onReschedule,
    onClose,
}: {
    appointment: Appointment;
    isToday: boolean;
    started: boolean;
    onReschedule: () => void;
    onClose: () => void;
}) {
    const [cancelling, setCancelling] = useState(false);
    const [reason, setReason] = useState('');
    const { status } = appointment;
    const waiting = status === 'scheduled' || status === 'confirmed';
    const pending = waiting || status === 'arrived';

    const change = (to: string) =>
        router.patch(
            AppointmentController.status.url(appointment.id),
            { status: to, cancel_reason: reason },
            {
                preserveScroll: true,
                onSuccess: onClose,
                onError: (errors) => toast.error(Object.values(errors)[0]),
            },
        );

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{appointment.patient}</DialogTitle>
                    <DialogDescription>
                        {appointment.service} · {time(appointment.start)}–
                        {time(appointment.end)} · {statuses[status].label}
                    </DialogDescription>
                </DialogHeader>

                <PatientRecord id={appointment.patient_id} />

                {cancelling ? (
                    <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            change('cancelled');
                        }}
                    >
                        <Input
                            aria-label="Motivo de la cancelación"
                            placeholder="Motivo de la cancelación"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            required
                            autoFocus
                        />
                        <Button variant="destructive">
                            <X /> Cancelar cita
                        </Button>
                    </form>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {status === 'scheduled' && (
                            <Button
                                className={action('confirmed')}
                                onClick={() => change('confirmed')}
                            >
                                <Check /> Confirmar
                            </Button>
                        )}
                        {isToday && waiting && (
                            <Button
                                className={action('arrived')}
                                onClick={() => change('arrived')}
                            >
                                <UserCheck /> Confirmar llegada
                            </Button>
                        )}
                        {(started || status === 'arrived') &&
                            status !== 'attended' && (
                                <Button
                                    className={action('attended')}
                                    onClick={() => change('attended')}
                                >
                                    <CheckCheck /> Atendida
                                </Button>
                            )}
                        {started && status !== 'no_show' && (
                            <Button
                                className={action('no_show')}
                                onClick={() => change('no_show')}
                            >
                                <TriangleAlert /> No asistió
                            </Button>
                        )}
                        {pending && (
                            <>
                                {waiting && (
                                    <Button
                                        variant="outline"
                                        onClick={onReschedule}
                                    >
                                        <CalendarClock /> Reprogramar
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setCancelling(true)}
                                >
                                    <X /> Cancelar cita
                                </Button>
                            </>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
