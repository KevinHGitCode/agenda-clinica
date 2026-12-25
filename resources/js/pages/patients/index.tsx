import { Head, Link, router, usePage } from '@inertiajs/react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { index, show } from '@/routes/patients';
import { PatientDialog } from './patient-dialog';
import type { Patient } from './patient-dialog';

type Props = {
    patients: {
        data: Patient[];
        current_page: number;
        last_page: number;
        total: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    search: string;
};

export default function Patients({ patients, search }: Props) {
    const canEdit = usePage().props.auth.user.role !== 'doctor';
    const [creating, setCreating] = useState(false);

    const [text, setText] = useState(search);

    const find = (value: string) =>
        router.get(index.url(), value ? { search: value } : {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });

    // Busca sola medio segundo después de dejar de escribir.
    useEffect(() => {
        if (text.trim() === search) {
            return;
        }

        const timer = setTimeout(() => find(text.trim()), 500);

        return () => clearTimeout(timer);
    }, [text, search]);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        find(text.trim());
    };

    return (
        <>
            <Head title="Pacientes" />

            <div className="p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Pacientes"
                        description={`Registrados: ${patients.total}`}
                    />
                    {canEdit && (
                        <Button onClick={() => setCreating(true)}>
                            <Plus /> Nuevo paciente
                        </Button>
                    )}
                </div>

                <form
                    onSubmit={submit}
                    role="search"
                    className="mb-4 flex max-w-md gap-2"
                >
                    <Input
                        name="search"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Nombre o documento"
                        aria-label="Buscar paciente"
                        className="bg-card"
                    />
                    <Button variant="outline">
                        <Search /> Buscar
                    </Button>
                </form>

                {patients.data.length === 0 ? (
                    <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                        {search
                            ? 'Ningún paciente coincide con la búsqueda.'
                            : 'Todavía no hay pacientes.'}
                    </p>
                ) : (
                    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                        {patients.data.map((patient) => (
                            <li key={patient.id}>
                                <Link
                                    href={show(patient.id)}
                                    className="flex items-center gap-3 p-4 hover:bg-accent"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                                    >
                                        {patient.first_name.charAt(0)}
                                        {patient.last_name.charAt(0)}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium">
                                            {patient.first_name}{' '}
                                            {patient.last_name}
                                        </span>
                                        <span className="block text-sm text-muted-foreground">
                                            {patient.document_type}{' '}
                                            {patient.document_number}
                                            {patient.age !== null &&
                                                ` · ${patient.age} años`}
                                        </span>
                                    </span>
                                    <ChevronRight className="size-5 text-muted-foreground" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}

                {patients.last_page > 1 && (
                    <nav
                        aria-label="Páginas"
                        className="mt-4 flex items-center justify-end gap-3 text-sm"
                    >
                        {patients.prev_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={patients.prev_page_url}>
                                    Anterior
                                </Link>
                            </Button>
                        )}
                        <span>
                            Página {patients.current_page} de{' '}
                            {patients.last_page}
                        </span>
                        {patients.next_page_url && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={patients.next_page_url}>
                                    Siguiente
                                </Link>
                            </Button>
                        )}
                    </nav>
                )}
            </div>

            <PatientDialog
                patient={creating ? null : undefined}
                onClose={() => setCreating(false)}
            />
        </>
    );
}

Patients.layout = {
    breadcrumbs: [{ title: 'Pacientes', href: index() }],
};
