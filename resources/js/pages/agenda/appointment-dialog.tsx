import { Link, router } from '@inertiajs/react';
import {
    CalendarClock,
    Check,
    CheckCheck,
    Copy,
    History,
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
import { useClipboard } from '@/hooks/use-clipboard';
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
};

function PatientRecord({ id }: { id: number }) {
    const [record, setRecord] = useState<PatientData | null>(null);
    const [failed, setFailed] = useState(false);
    const [, copy] = useClipboard();
    const copyText = async (text: string, label: string | null) => {
        if (await copy(text)) {
            toast.success(`${label} copiado.`);
        } else {
            toast.error('No se pudo copiar.');
        }
    };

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

    const { patient } = record;

    return (
        <div className="min-w-0 space-y-1">
            <dl
                aria-label="Datos del paciente"
                className="grid grid-cols-2 gap-3 rounded-lg border p-3 text-sm"
            >
                {[
                    [
                        'Documento',
                        `${patient.document_type} ${patient.document_number}`,
                        patient.document_number,
                    ],
                    [
                        'Edad',
                        patient.age === null ? null : `${patient.age} años`,
                        null,
                    ],
                    ['Teléfono', patient.phone, patient.phone],
                    ['Correo', patient.email, patient.email],
                ].map(([label, value, copyable]) => (
                    <div key={label} className="min-w-0">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="break-all">
                            {copyable ? (
                                <button
                                    type="button"
                                    title={`Copiar ${label?.toLowerCase()}`}
                                    onClick={() => copyText(copyable, label)}
                                    className="group inline-flex cursor-pointer items-center gap-1.5 rounded text-left hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    {value}
                                    <Copy
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary"
                                    />
                                </button>
                            ) : (
                                (value ?? 'Sin registrar')
                            )}
                        </dd>
                    </div>
                ))}
            </dl>

            <div className="flex justify-end">
                <Button asChild variant="link" size="sm" className="px-0">
                    <Link href={show(id, { query: { tab: 'citas' } })}>
                        <History /> Ver historial de citas
                    </Link>
                </Button>
            </div>
        </div>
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
                        {started &&
                            status !== 'no_show' &&
                            status !== 'attended' && (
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
