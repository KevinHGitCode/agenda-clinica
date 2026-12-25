import { statuses } from '@/pages/agenda/types';

export type Item = {
    id: number;
    patient_id: number;
    patient: string;
    service: string;
    site: string;
    time: string;
    status: keyof typeof statuses;
    can_be_seen: boolean;
};

export type Detail = Item & {
    age: number | null;
    document: string;
    phone: string | null;
    email: string | null;
};

export const isPending = (status: Item['status']) =>
    status === 'scheduled' || status === 'confirmed' || status === 'arrived';

export function StatusBadge({ status }: { status: Item['status'] }) {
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

/** Datos del paciente y de la cita: se ven en la fila y al atender. */
export function PatientHeader({ current }: { current: Detail }) {
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold">{current.patient}</h2>
                    <p className="text-sm text-muted-foreground">
                        {current.time} · {current.service} · {current.site}
                    </p>
                </div>
                <StatusBadge status={current.status} />
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-lg border p-3 text-sm">
                {[
                    ['Documento', current.document],
                    ['Edad', current.age !== null && `${current.age} años`],
                    ['Teléfono', current.phone],
                    ['Correo', current.email],
                ].map(([label, value]) => (
                    <div key={String(label)} className="min-w-0">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="break-all">
                            {value || 'Sin registrar'}
                        </dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}
