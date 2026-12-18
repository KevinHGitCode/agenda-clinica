import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCheck } from 'lucide-react';
import ConsultationController from '@/actions/App/Http/Controllers/ConsultationController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/consultations';
import { show } from '@/routes/patients';
import { isPending, PatientHeader } from './patient';
import type { Detail } from './patient';

type Props = {
    current: Detail;
    date: string;
    history: {
        id: number;
        date: string;
        service: string;
        doctor: string;
    }[];
    notes: { id: number; date: string; service: string; body: string }[];
};

export default function Attend({ current, date, history, notes }: Props) {
    const form = useForm({ body: '' });
    const open = isPending(current.status) && current.can_be_seen;

    return (
        <>
            <Head title={`Atención de ${current.patient}`} />

            <div className="space-y-4 p-4 md:p-6">
                <Button asChild variant="link" className="px-0">
                    <Link href={index({ query: { date } })}>
                        <ArrowLeft /> Volver a la lista
                    </Link>
                </Button>

                <div className="grid items-start gap-4 lg:grid-cols-[1fr_24rem]">
                    <section
                        aria-label="Atención"
                        className="space-y-4 rounded-xl border bg-card p-4 md:p-6"
                    >
                        <PatientHeader current={current} />

                        <div>
                            <h3 className="mb-2 font-medium">
                                Tus notas anteriores
                            </h3>
                            {notes.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Aún no has escrito notas de este paciente.
                                </p>
                            ) : (
                                <ul className="max-h-64 space-y-2 overflow-y-auto">
                                    {notes.map((note) => (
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
                                        ConsultationController.finish.url(
                                            current.id,
                                        ),
                                    );
                                }}
                                className="space-y-2"
                            >
                                <label htmlFor="body" className="font-medium">
                                    Nota de hoy
                                </label>
                                <textarea
                                    id="body"
                                    rows={10}
                                    maxLength={5000}
                                    value={form.data.body}
                                    onChange={(e) =>
                                        form.setData('body', e.target.value)
                                    }
                                    className="w-full rounded-md border border-input bg-transparent p-3 text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                                />
                                <InputError message={form.errors.body} />
                                <Button disabled={form.processing}>
                                    <CheckCheck /> Guardar nota y finalizar
                                    atención
                                </Button>
                            </form>
                        )}
                    </section>

                    <section
                        aria-label="Consultas anteriores"
                        className="rounded-xl border bg-card p-4"
                    >
                        <h2 className="mb-2 font-medium">
                            Consultas anteriores
                        </h2>
                        {history.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Es su primera consulta registrada.
                            </p>
                        ) : (
                            <ul className="max-h-[28rem] divide-y overflow-y-auto">
                                {history.map((visit) => (
                                    <li key={visit.id} className="py-2 text-sm">
                                        <b>
                                            {visit.date} · {visit.service}
                                        </b>
                                        <span className="block text-muted-foreground">
                                            {visit.doctor}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Button asChild variant="link" className="px-0">
                            <Link href={show(current.patient_id)}>
                                Ver ficha completa
                            </Link>
                        </Button>
                    </section>
                </div>
            </div>
        </>
    );
}

Attend.layout = {
    breadcrumbs: [{ title: 'Consulta externa', href: index() }],
};
