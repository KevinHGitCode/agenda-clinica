import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { NoteText } from '@/components/note-text';
import { Button } from '@/components/ui/button';
import { plainNote } from '@/lib/note-format';
import { index } from '@/routes/consultations';
import { show } from '@/routes/patients';
import { NoteSheet } from './note-sheet';
import type { Draft } from './note-sheet';
import { PatientHeader } from './patient';
import type { Detail } from './patient';

type Props = {
    current: Detail;
    date: string;
    writable: boolean;
    draft: Draft;
    notes: { id: number; date: string; service: string; body: string }[];
};

export default function Attend({
    current,
    date,
    writable,
    draft,
    notes,
}: Props) {
    const [picked, setPicked] = useState<number | null>(null);
    const note = notes.find((n) => n.id === picked) ?? notes[0];

    return (
        <>
            <Head title={`Atención de ${current.patient}`} />

            <div className="space-y-4 p-4 md:p-6">
                <section
                    aria-label="Paciente"
                    className="rounded-xl border bg-card p-4"
                >
                    <PatientHeader current={current} />
                </section>

                <div className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <section
                        aria-label="Tus notas anteriores"
                        className="overflow-hidden rounded-xl border bg-card"
                    >
                        <h2 className="border-b p-3 font-medium">
                            Tus notas anteriores
                        </h2>
                        {notes.length === 0 ? (
                            <p className="p-3 text-sm text-muted-foreground">
                                Aún no has escrito notas de este paciente.
                            </p>
                        ) : (
                            <div className="max-h-96 overflow-y-auto">
                                <table className="w-full table-fixed text-left text-sm">
                                    <thead className="sticky top-0 bg-card text-muted-foreground">
                                        <tr className="border-b">
                                            <th className="w-28 p-3 font-medium">
                                                Fecha
                                            </th>
                                            <th className="p-3 font-medium">
                                                Servicio
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {notes.map((n) => (
                                            <tr
                                                key={n.id}
                                                onClick={() => setPicked(n.id)}
                                                className={`cursor-pointer hover:bg-accent ${n.id === note?.id ? 'bg-accent' : ''}`}
                                            >
                                                <td className="p-3">
                                                    <button
                                                        type="button"
                                                        aria-current={
                                                            n.id === note?.id
                                                        }
                                                        className="cursor-pointer font-medium"
                                                    >
                                                        {n.date}
                                                    </button>
                                                </td>
                                                <td className="p-3">
                                                    {n.service}
                                                    <span className="block truncate text-muted-foreground">
                                                        {plainNote(n.body)}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <Button
                                asChild
                                variant="link"
                                className="mr-auto px-0"
                            >
                                <Link
                                    href={show(current.patient_id, {
                                        query: { atencion: current.id },
                                    })}
                                >
                                    Ver ficha completa
                                </Link>
                            </Button>
                            {writable ? (
                                <NoteSheet
                                    key={current.id}
                                    id={current.id}
                                    draft={draft}
                                    backHref={index.url({ query: { date } })}
                                />
                            ) : (
                                <Button asChild variant="outline">
                                    <Link href={index({ query: { date } })}>
                                        Regresar
                                    </Link>
                                </Button>
                            )}
                        </div>

                        {note && (
                            <article className="rounded-xl border bg-card p-4">
                                <h3 className="font-medium">
                                    {note.date} · {note.service}
                                </h3>
                                <NoteText
                                    body={note.body}
                                    className="mt-2 text-sm"
                                />
                            </article>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Attend.layout = {
    breadcrumbs: [{ title: 'Consulta externa', href: index() }],
};
