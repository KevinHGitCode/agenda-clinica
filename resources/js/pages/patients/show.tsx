import { Head, Link, setLayoutProps, usePage } from '@inertiajs/react';
import { ArrowLeft, Cake, IdCard, Mail, Pencil, Phone } from 'lucide-react';
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { show as attend } from '@/routes/consultations';
import { index, show } from '@/routes/patients';
import { Notes } from './notes';
import type { Visit } from './notes';
import { PatientDialog } from './patient-dialog';
import type { Patient } from './patient-dialog';

const statuses = {
    scheduled: ['Programada', 'bg-blue-100 text-blue-900'],
    confirmed: ['Confirmada', 'bg-teal-100 text-teal-900'],
    arrived: ['En sala', 'bg-purple-100 text-purple-900'],
    attended: ['Atendida', 'bg-green-100 text-green-900'],
    no_show: ['No asistió', 'bg-amber-100 text-amber-900'],
    cancelled: ['Cancelada', 'bg-gray-100 text-gray-600 line-through'],
};

type Appointment = {
    id: number;
    starts_at: string;
    service: string;
    doctor: string;
    status: keyof typeof statuses;
};

// Las citas se guardan en UTC y se muestran en hora de Colombia.
const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('es-CO', {
        timeZone: 'America/Bogota',
        ...options,
    }).format(new Date(iso));

export default function ShowPatient({
    patient,
    appointments,
    visits,
}: {
    patient: Patient;
    appointments: Appointment[];
    visits: Visit[] | null;
}) {
    // Solo el médico recibe las notas.
    const tabs = visits ? ['Datos', 'Citas', 'Notas'] : ['Datos', 'Citas'];
    const canEdit = usePage().props.auth.user.role !== 'doctor';
    // La agenda enlaza directo al historial con ?tab=citas.
    const { url } = usePage();
    const [tab, setTab] = useState(url.includes('tab=citas') ? 1 : 0);
    // Solo quien llega desde una atención tiene cómo volver a ella.
    const attention = url.match(/[?&]atencion=(\d+)/)?.[1];
    const [editing, setEditing] = useState(false);
    const name = `${patient.first_name} ${patient.last_name}`;

    setLayoutProps({
        breadcrumbs: [
            { title: 'Pacientes', href: index() },
            { title: name, href: show(patient.id) },
        ],
    });

    const onKeyDown = (event: KeyboardEvent) => {
        const next = {
            ArrowRight: (tab + 1) % tabs.length,
            ArrowLeft: (tab + tabs.length - 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
        }[event.key];

        if (next !== undefined) {
            event.preventDefault();
            setTab(next);
            document.getElementById(`tab-${next}`)?.focus();
        }
    };

    const details = [
        {
            icon: IdCard,
            label: 'Documento',
            value: `${patient.document_type} ${patient.document_number}`,
        },
        {
            icon: Cake,
            label: 'Edad',
            value: patient.age === null ? null : `${patient.age} años`,
        },
        { icon: Phone, label: 'Teléfono', value: patient.phone },
        { icon: Mail, label: 'Correo', value: patient.email },
    ];

    return (
        <>
            <Head title={name} />

            <div className="p-4 md:p-6">
                {attention && (
                    <Button asChild variant="link" className="mb-2 px-0">
                        <Link href={attend(Number(attention))}>
                            <ArrowLeft /> Volver a la atención
                        </Link>
                    </Button>
                )}
                <div className="rounded-xl border bg-card p-4 md:p-6">
                    <div className="mb-4 flex flex-wrap items-center gap-4">
                        <span
                            aria-hidden="true"
                            className="flex size-14 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
                        >
                            {patient.first_name.charAt(0)}
                            {patient.last_name.charAt(0)}
                        </span>
                        <h1 className="flex-1 text-xl font-semibold">{name}</h1>
                        {canEdit && (
                            <Button
                                variant="outline"
                                onClick={() => setEditing(true)}
                            >
                                <Pencil /> Editar
                            </Button>
                        )}
                    </div>

                    <div
                        role="tablist"
                        aria-label="Ficha del paciente"
                        onKeyDown={onKeyDown}
                        className="flex gap-6 border-b"
                    >
                        {tabs.map((label, i) => (
                            <button
                                key={label}
                                id={`tab-${i}`}
                                role="tab"
                                type="button"
                                aria-selected={tab === i}
                                aria-controls="panel"
                                tabIndex={tab === i ? 0 : -1}
                                onClick={() => setTab(i)}
                                className="-mb-px cursor-pointer border-b-2 border-transparent px-2 py-2 text-muted-foreground aria-selected:border-primary aria-selected:font-semibold aria-selected:text-primary"
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div
                        id="panel"
                        role="tabpanel"
                        aria-labelledby={`tab-${tab}`}
                        tabIndex={0}
                        className="min-h-48 pt-4"
                    >
                        {tab === 0 && (
                            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {details.map(({ icon: Icon, label, value }) => (
                                    <div key={label} className="flex gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                                            <Icon className="size-5" />
                                        </span>
                                        <div className="min-w-0">
                                            <dt className="text-sm text-muted-foreground">
                                                {label}
                                            </dt>
                                            <dd className="break-words">
                                                {value ?? 'Sin registrar'}
                                            </dd>
                                        </div>
                                    </div>
                                ))}
                            </dl>
                        )}

                        {tab === 1 &&
                            (appointments.length === 0 ? (
                                <p className="p-6 text-center text-muted-foreground">
                                    Este paciente todavía no tiene citas.
                                </p>
                            ) : (
                                <ul className="divide-y">
                                    {appointments.map((a) => (
                                        <li
                                            key={a.id}
                                            className="flex items-center gap-3 py-3"
                                        >
                                            <span className="w-14 rounded-lg bg-secondary py-1 text-center leading-tight text-secondary-foreground">
                                                <b className="block text-lg">
                                                    {format(a.starts_at, {
                                                        day: '2-digit',
                                                    })}
                                                </b>
                                                {format(a.starts_at, {
                                                    month: 'short',
                                                })}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium">
                                                    {a.service}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {a.doctor} ·{' '}
                                                    {format(a.starts_at, {
                                                        year: 'numeric',
                                                        hour: 'numeric',
                                                        minute: '2-digit',
                                                    })}
                                                </p>
                                            </div>
                                            <Badge
                                                className={
                                                    statuses[a.status][1]
                                                }
                                            >
                                                {statuses[a.status][0]}
                                            </Badge>
                                        </li>
                                    ))}
                                </ul>
                            ))}

                        {tab === 2 && visits && <Notes visits={visits} />}
                    </div>
                </div>
            </div>

            <PatientDialog
                patient={editing ? patient : undefined}
                onClose={() => setEditing(false)}
            />
        </>
    );
}
