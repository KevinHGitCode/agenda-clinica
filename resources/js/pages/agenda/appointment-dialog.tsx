import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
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
import { statuses, time } from './types';
import type { Appointment } from './types';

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

                <Link
                    href={show(appointment.patient_id)}
                    className="text-sm text-primary underline"
                >
                    Ver ficha del paciente
                </Link>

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
                        <Button variant="destructive">Cancelar cita</Button>
                    </form>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {status === 'scheduled' && (
                            <Button onClick={() => change('confirmed')}>
                                Confirmar
                            </Button>
                        )}
                        {isToday && waiting && (
                            <Button onClick={() => change('arrived')}>
                                Confirmar llegada
                            </Button>
                        )}
                        {(started || status === 'arrived') &&
                            status !== 'attended' && (
                                <Button
                                    variant="outline"
                                    onClick={() => change('attended')}
                                >
                                    Atendida
                                </Button>
                            )}
                        {started && status !== 'no_show' && (
                            <Button
                                variant="outline"
                                onClick={() => change('no_show')}
                            >
                                No asistió
                            </Button>
                        )}
                        {pending && (
                            <>
                                {waiting && (
                                    <Button
                                        variant="outline"
                                        onClick={onReschedule}
                                    >
                                        Reprogramar
                                    </Button>
                                )}
                                <Button
                                    variant="ghost"
                                    onClick={() => setCancelling(true)}
                                >
                                    Cancelar cita
                                </Button>
                            </>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
