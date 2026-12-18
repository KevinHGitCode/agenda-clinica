import { Head, Link, router, useForm, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import AppointmentController from '@/actions/App/Http/Controllers/AppointmentController';
import ConsultationController from '@/actions/App/Http/Controllers/ConsultationController';
import DatePicker from '@/components/date-picker';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { statuses } from '@/pages/agenda/types';
import { index } from '@/routes/consultations';
import { show } from '@/routes/patients';

type Item = {
    id: number;
    patient_id: number;
    patient: string;
    service: string;
    site: string;
    time: string;
    status: keyof typeof statuses;
    can_be_seen: boolean;
};

type Current = Item & {
    age: number | null;
    document: string;
    phone: string | null;
    history: { id: number; body: string; date: string; service: string }[];
};

type Props = {
    date: string;
    today: string;
    appointments: Item[];
    current: Current | null;
};

const isPending = (status: Item['status']) =>
    status === 'scheduled' || status === 'confirmed' || status === 'arrived';

function StatusBadge({ status }: { status: Item['status'] }) {
    const { label, icon: Icon, color } = statuses[status];

    return (
        <span
            className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${color}`}
        >
            <Icon aria-hidden="true" className="size-3.5" />
            {label}
        </span>
    );
}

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

    const [onlyPending, setOnlyPending] = useState(false);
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

                <div className="grid items-start gap-4 lg:grid-cols-[22rem_1fr]">
                    <div className="space-y-3">
                        <div
                            role="group"
                            aria-label="Filtrar pacientes"
                            className="flex gap-2"
                        >
                            {[false, true].map((value) => (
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

                    {current ? (
                        <Attention key={current.id} current={current} />
                    ) : (
                        <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                            <p>Elige un paciente de la lista.</p>
                            {next && (
                                <Button
                                    className="mt-4"
                                    onClick={() => open(date, next.id)}
                                >
                                    Atender a {next.patient}
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

function Attention({ current }: { current: Current }) {
    const form = useForm({ body: '' });
    const open = isPending(current.status) && current.can_be_seen;

    return (
        <section
            aria-label={`Atención de ${current.patient}`}
            className="order-first space-y-4 rounded-xl border bg-card p-4 md:p-6 lg:order-none"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold">{current.patient}</h2>
                    <p className="text-sm text-muted-foreground">
                        {current.document}
                        {current.age !== null && ` · ${current.age} años`}
                        {current.phone && ` · ${current.phone}`}
                    </p>
                    <p className="text-sm text-muted-foreground">
                        {current.time} · {current.service} · {current.site}
                    </p>
                </div>
                <StatusBadge status={current.status} />
            </div>

            <div>
                <h3 className="mb-2 font-medium">Tus notas anteriores</h3>
                {current.history.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Aún no has escrito notas de este paciente.
                    </p>
                ) : (
                    <ul className="max-h-56 space-y-2 overflow-y-auto">
                        {current.history.map((note) => (
                            <li
                                key={note.id}
                                className="rounded-lg bg-muted/60 p-3 text-sm"
                            >
                                <b>
                                    {note.date} · {note.service}
                                </b>
                                <p className="break-words whitespace-pre-wrap">
                                    {note.body}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {open && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post(
                            ConsultationController.finish.url(current.id),
                        );
                    }}
                    className="space-y-2"
                >
                    <label htmlFor="body" className="font-medium">
                        Nota de hoy
                    </label>
                    <textarea
                        id="body"
                        rows={5}
                        maxLength={5000}
                        value={form.data.body}
                        onChange={(e) => form.setData('body', e.target.value)}
                        className="w-full rounded-md border border-input bg-transparent p-3 text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    />
                    <InputError message={form.errors.body} />
                    <div className="flex flex-wrap gap-2">
                        <Button disabled={form.processing}>
                            Finalizar consulta
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                router.patch(
                                    AppointmentController.status.url(
                                        current.id,
                                    ),
                                    { status: 'no_show' },
                                    {
                                        preserveScroll: true,
                                        onError: (errors) =>
                                            toast.error(
                                                Object.values(errors)[0],
                                            ),
                                    },
                                )
                            }
                        >
                            No asistió
                        </Button>
                    </div>
                </form>
            )}

            {isPending(current.status) && !current.can_be_seen && (
                <p className="text-sm text-muted-foreground">
                    Podrás atender esta cita a su hora o cuando recepción marque
                    la llegada.
                </p>
            )}

            <Link
                href={show(current.patient_id)}
                className="inline-block text-sm text-primary underline"
            >
                Ver ficha completa
            </Link>
        </section>
    );
}

Consultations.layout = {
    breadcrumbs: [{ title: 'Consulta externa', href: index() }],
};
