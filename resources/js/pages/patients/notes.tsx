import { Form } from '@inertiajs/react';
import { useState } from 'react';
import ClinicalNoteController from '@/actions/App/Http/Controllers/ClinicalNoteController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';

export type Visit = {
    id: number;
    starts_at: string;
    service: string;
    notes: { id: number; body: string; created_at: string }[];
};

const format = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    dateStyle: 'medium',
    timeStyle: 'short',
});

export function Notes({ visits }: { visits: Visit[] }) {
    const [writing, setWriting] = useState<number | null>(null);

    if (visits.length === 0) {
        return (
            <p className="p-6 text-center text-muted-foreground">
                Aún no tienes citas para anotar con este paciente.
            </p>
        );
    }

    return (
        <>
            <p className="mb-2 text-sm text-muted-foreground">
                Solo tú ves estas notas. Una vez guardadas no se editan.
            </p>
            <ul className="divide-y">
                {visits.map((visit) => (
                    <li key={visit.id} className="space-y-2 py-3">
                        <p className="font-medium">
                            {visit.service} ·{' '}
                            {format.format(new Date(visit.starts_at))}
                        </p>
                        {visit.notes.map((note) => (
                            <div
                                key={note.id}
                                className="rounded-lg bg-muted/60 p-3 text-sm"
                            >
                                <p className="break-words whitespace-pre-wrap">
                                    {note.body}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {format.format(new Date(note.created_at))}
                                </p>
                            </div>
                        ))}

                        {writing === visit.id ? (
                            <Form
                                {...ClinicalNoteController.store.form(visit.id)}
                                options={{ preserveScroll: true }}
                                onSuccess={() => setWriting(null)}
                                className="space-y-2"
                            >
                                {({ processing, errors }) => (
                                    <>
                                        <textarea
                                            name="body"
                                            aria-label={`Nota de ${visit.service}`}
                                            rows={4}
                                            maxLength={5000}
                                            required
                                            autoFocus
                                            className="w-full rounded-md border border-input bg-transparent p-3 text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                                        />
                                        <InputError message={errors.body} />
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                disabled={processing}
                                            >
                                                Guardar nota
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => setWriting(null)}
                                            >
                                                Descartar
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        ) : (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setWriting(visit.id)}
                            >
                                Agregar nota
                            </Button>
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}
