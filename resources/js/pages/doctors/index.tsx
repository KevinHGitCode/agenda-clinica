import { Head } from '@inertiajs/react';
import { Settings2 } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { index } from '@/routes/doctors';
import { days, DoctorForm } from './doctor-form';
import type { Doctor, Service, Site } from './doctor-form';

type Props = { doctors: Doctor[]; services: Service[]; sites: Site[] };

export default function Doctors({ doctors, services, sites }: Props) {
    const [editing, setEditing] = useState<Doctor | null>(null);

    return (
        <>
            <Head title="Médicos" />

            <div className="p-4 md:p-6">
                <Heading
                    title="Médicos"
                    description="Qué atiende cada uno y en qué horario. Se crean en Usuarios."
                />

                {doctors.length === 0 ? (
                    <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                        Todavía no hay médicos.
                    </p>
                ) : (
                    <ul className="divide-y rounded-xl border bg-card">
                        {doctors.map((doctor) => (
                            <li
                                key={doctor.id}
                                className="flex flex-wrap items-center gap-3 p-4"
                            >
                                <div className="min-w-48 flex-1">
                                    <p className="font-medium">{doctor.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {doctor.specialty} · Servicios:{' '}
                                        {doctor.services.length}
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-1">
                                        {doctor.schedules.length === 0 && (
                                            <Badge variant="outline">
                                                Sin horario
                                            </Badge>
                                        )}
                                        {doctor.schedules.map((s) => (
                                            <Badge
                                                key={`${s.weekday}-${s.start_time}`}
                                                variant="secondary"
                                            >
                                                {days[s.weekday].slice(0, 3)}{' '}
                                                {s.start_time}–{s.end_time}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                                {!doctor.active && (
                                    <Badge variant="outline">Inactivo</Badge>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditing(doctor)}
                                    aria-label={`Configurar ${doctor.name}`}
                                >
                                    <Settings2 /> Configurar
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>{editing?.name}</DialogTitle>
                        <DialogDescription>
                            Deja la duración vacía para usar la del servicio.
                        </DialogDescription>
                    </DialogHeader>
                    {editing && (
                        <DoctorForm
                            key={editing.id}
                            doctor={editing}
                            services={services}
                            sites={sites}
                            onDone={() => setEditing(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

Doctors.layout = {
    breadcrumbs: [{ title: 'Médicos', href: index() }],
};
