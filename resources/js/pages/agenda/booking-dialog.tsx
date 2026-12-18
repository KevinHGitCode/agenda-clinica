import { useForm } from '@inertiajs/react';
import { TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import AppointmentController from '@/actions/App/Http/Controllers/AppointmentController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { patients as searchPatients, slots } from '@/routes/agenda';
import { time } from './types';
import type { Appointment, Doctor } from './types';

export type Booking = {
    appointment?: Appointment;
    doctorId?: number;
    start?: number;
};

type Props = {
    booking: Booking;
    doctors: Doctor[];
    sites: { id: number; name: string }[];
    siteId: number;
    date: string;
    onClose: () => void;
};

type Found = { id: number; name: string; document: string };

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
    const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal,
    });

    if (!response.ok) {
        throw new Error(response.statusText);
    }

    return response.json() as Promise<T>;
}

export function BookingDialog({
    booking,
    doctors,
    sites,
    siteId,
    date,
    onClose,
}: Props) {
    const { appointment } = booking;
    const form = useForm({
        patient_id: '',
        doctor_id: String(appointment?.doctor_id ?? booking.doctorId ?? ''),
        service_id: String(appointment?.service_id ?? ''),
        site_id: String(siteId),
        date,
        time:
            appointment || booking.start !== undefined
                ? time(appointment?.start ?? booking.start ?? 0)
                : '',
        duration_minutes: appointment
            ? String(appointment.end - appointment.start)
            : '',
    });
    const { data, setData, errors } = form;

    const doctor = doctors.find((d) => String(d.id) === data.doctor_id);
    const service = doctor?.services.find(
        (s) => String(s.id) === data.service_id,
    );
    const duration = Number(data.duration_minutes || service?.duration || 0);

    const [free, setFree] = useState<string[] | null>(null);

    useEffect(() => {
        const abort = new AbortController();

        if (data.doctor_id && data.date && duration >= 5) {
            getJson<string[]>(
                slots.url({
                    query: {
                        doctor_id: data.doctor_id,
                        site_id: data.site_id,
                        date: data.date,
                        duration,
                        ignore: appointment?.id,
                    },
                }),
                abort.signal,
            )
                .then(setFree)
                .catch(() => !abort.signal.aborted && setFree(null));
        }

        return () => abort.abort();
    }, [data.doctor_id, data.site_id, data.date, duration, appointment?.id]);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        if (appointment) {
            form.put(
                AppointmentController.update.url(appointment.id),
                options,
            );
        } else {
            form.post(AppointmentController.store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {appointment ? 'Reprogramar cita' : 'Nueva cita'}
                    </DialogTitle>
                    <DialogDescription>
                        {appointment
                            ? appointment.patient
                            : 'Busca el paciente y elige una hora libre.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                    {!appointment && (
                        <PatientPicker
                            onPick={(id) => setData('patient_id', id)}
                            error={errors.patient_id}
                        />
                    )}
                    <Choice
                        id="doctor_id"
                        label="Médico"
                        value={data.doctor_id}
                        options={doctors}
                        onChange={(v) =>
                            setData((d) => ({
                                ...d,
                                doctor_id: v,
                                service_id: '',
                            }))
                        }
                        error={errors.doctor_id}
                    />
                    <Choice
                        id="service_id"
                        label="Servicio"
                        value={data.service_id}
                        options={doctor?.services ?? []}
                        onChange={(v) =>
                            setData((d) => ({
                                ...d,
                                service_id: v,
                                duration_minutes: '',
                            }))
                        }
                        error={errors.service_id}
                    />
                    <Choice
                        id="site_id"
                        label="Sede"
                        value={data.site_id}
                        options={sites}
                        onChange={(v) => setData('site_id', v)}
                        error={errors.site_id}
                    />
                    <div className="grid content-start gap-2">
                        <Label htmlFor="date">Fecha</Label>
                        <Input
                            id="date"
                            type="date"
                            value={data.date}
                            onChange={(e) => setData('date', e.target.value)}
                            required
                        />
                        <InputError message={errors.date} />
                    </div>
                    <div className="grid content-start gap-2">
                        <Label htmlFor="time">Hora</Label>
                        <Input
                            id="time"
                            type="time"
                            value={data.time}
                            onChange={(e) => setData('time', e.target.value)}
                            required
                        />
                    </div>
                    <div className="grid content-start gap-2">
                        <Label htmlFor="duration_minutes">
                            Duración (min)
                        </Label>
                        <Input
                            id="duration_minutes"
                            type="number"
                            min={5}
                            max={480}
                            placeholder={service?.duration.toString()}
                            value={data.duration_minutes}
                            onChange={(e) =>
                                setData('duration_minutes', e.target.value)
                            }
                        />
                        <InputError message={errors.duration_minutes} />
                    </div>

                    {errors.time && (
                        <div
                            role="alert"
                            className="flex gap-3 rounded-xl border border-[#f3d9a4] bg-[#fff8eb] p-3 text-sm text-[#92580a] sm:col-span-2"
                        >
                            <TriangleAlert className="size-5 shrink-0" />
                            <p>
                                <b className="block">No se pudo guardar</b>
                                {errors.time}
                            </p>
                        </div>
                    )}

                    {service && free && (
                        <div className="sm:col-span-2">
                            <p className="mb-2 text-sm text-muted-foreground">
                                {free.length === 0
                                    ? 'No quedan horas libres ese día.'
                                    : 'Horas libres'}
                            </p>
                            <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto">
                                {free.map((slot) => (
                                    <Button
                                        key={slot}
                                        type="button"
                                        size="sm"
                                        variant={
                                            slot === data.time
                                                ? 'default'
                                                : 'outline'
                                        }
                                        aria-pressed={slot === data.time}
                                        onClick={() => setData('time', slot)}
                                    >
                                        {slot}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}

                    <DialogFooter className="sm:col-span-2">
                        <Button disabled={form.processing}>
                            {appointment ? 'Guardar cambio' : 'Agendar'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function Choice({
    id,
    label,
    value,
    options,
    onChange,
    error,
}: {
    id: string;
    label: string;
    value: string;
    options: { id: number; name: string }[];
    onChange: (value: string) => void;
    error?: string;
}) {
    return (
        <div className="grid content-start gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger id={id} className="w-full">
                    <SelectValue placeholder="Elige" />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                            {option.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <InputError message={error} />
        </div>
    );
}

function PatientPicker({
    onPick,
    error,
}: {
    onPick: (id: string) => void;
    error?: string;
}) {
    const [text, setText] = useState('');
    const [found, setFound] = useState<Found[]>([]);
    const [picked, setPicked] = useState<Found | null>(null);

    useEffect(() => {
        const abort = new AbortController();
        // Espera a que se termine de escribir antes de consultar.
        const timer = setTimeout(() => {
            if (!picked && text.trim().length >= 2) {
                getJson<Found[]>(
                    searchPatients.url({ query: { search: text } }),
                    abort.signal,
                )
                    .then(setFound)
                    .catch(() => !abort.signal.aborted && setFound([]));
            } else {
                setFound([]);
            }
        }, 250);

        return () => {
            clearTimeout(timer);
            abort.abort();
        };
    }, [text, picked]);

    return (
        <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="patient">Paciente</Label>
            <Input
                id="patient"
                autoComplete="off"
                placeholder="Nombre o documento"
                value={picked ? `${picked.name} · ${picked.document}` : text}
                onChange={(e) => {
                    setText(picked ? '' : e.target.value);
                    setPicked(null);
                    onPick('');
                }}
            />
            {found.length > 0 && (
                <ul className="divide-y rounded-lg border">
                    {found.map((patient) => (
                        <li key={patient.id}>
                            <button
                                type="button"
                                className="w-full px-3 py-2 text-left text-sm hover:bg-accent"
                                onClick={() => {
                                    setPicked(patient);
                                    setFound([]);
                                    onPick(String(patient.id));
                                }}
                            >
                                {patient.name} · {patient.document}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <InputError message={error} />
        </div>
    );
}
