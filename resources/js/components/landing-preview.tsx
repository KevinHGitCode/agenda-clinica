// Componentes reales de la aplicación con datos inventados. `inert`: se ven, no se usan.
import { NoteText } from '@/components/note-text';
import { AgendaColumn } from '@/pages/agenda/agenda-column';
import { statuses } from '@/pages/agenda/types';
import type { Appointment } from '@/pages/agenda/types';
import { PatientHeader } from '@/pages/consultations/patient';

const at = (hour: number, minutes = 0) => hour * 60 + minutes;

let id = 0;
const visit = (
    patient: string,
    service: string,
    status: Appointment['status'],
    start: number,
    length: number,
): Appointment => ({
    id: ++id,
    patient_id: id,
    patient,
    doctor_id: 0,
    service_id: 0,
    service,
    status,
    start,
    end: start + length,
});

const columns = [
    {
        name: 'Dr. Gómez',
        specialty: 'Fisioterapia',
        appointments: [
            visit('Sara Gil', 'Terapia', 'attended', at(8), 60),
            visit('Iván Díaz', 'Terapia', 'arrived', at(9, 30), 60),
            visit('Elsa Peña', 'Valoración', 'scheduled', at(11), 30),
        ],
        slots: [{ start: at(10, 30), end: at(11), past: false }],
    },
    {
        name: 'Dra. Pérez',
        specialty: 'Medicina general',
        appointments: [
            visit('Juan Ruiz', 'Control', 'attended', at(8, 30), 30),
            visit('Ana Gil', 'Valoración', 'arrived', at(9, 15), 45),
            visit('Pedro Sol', 'Control', 'confirmed', at(10, 15), 30),
        ],
        slots: [{ start: at(11), end: at(11, 45), past: false }],
    },
    {
        name: 'Dra. Rojas',
        specialty: 'Odontología',
        appointments: [
            visit('Hugo Ríos', 'Limpieza', 'attended', at(8), 45),
            visit('Marta Cruz', 'Limpieza', 'no_show', at(9), 45),
            visit('Luis Mora', 'Limpieza', 'confirmed', at(10, 30), 45),
        ],
        slots: [{ start: at(9, 45), end: at(10, 30), past: false }],
    },
];

/** Marco de ventana, para que las capturas se vean como una aplicación. */
function Frame({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <figure
            aria-label={label}
            className="overflow-hidden rounded-2xl border bg-card shadow-xl"
        >
            <div aria-hidden="true" className="flex gap-1.5 border-b p-3">
                <span className="size-2.5 rounded-full bg-[#e8837a]" />
                <span className="size-2.5 rounded-full bg-[#f5d597]" />
                <span className="size-2.5 rounded-full bg-[#b9deb9]" />
            </div>
            <div inert className="p-3 md:p-4">
                {children}
            </div>
        </figure>
    );
}

export function AgendaPreview() {
    return (
        <Frame label="Vista de la agenda">
            <ul className="mb-3 flex flex-wrap gap-2">
                {Object.values(statuses).map(({ label, icon: Icon, color }) => (
                    <li
                        key={label}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${color}`}
                    >
                        <Icon aria-hidden="true" className="size-3.5" />
                        {label}
                    </li>
                ))}
            </ul>
            <div className="flex gap-2 overflow-hidden">
                {columns.map((column, n) => (
                    <AgendaColumn
                        key={column.name}
                        column={column}
                        slots={column.slots}
                        from={at(8)}
                        to={at(12)}
                        current={at(9, 40)}
                        first={n === 0}
                    />
                ))}
            </div>
        </Frame>
    );
}

export function ConsultationPreview() {
    return (
        <Frame label="Vista de la consulta">
            <div className="space-y-3">
                <PatientHeader
                    current={{
                        id: 0,
                        patient_id: 0,
                        patient: 'Ana Gil',
                        service: 'Valoración',
                        site: 'Sede Centro',
                        time: '09:15',
                        status: 'arrived',
                        can_be_seen: true,
                        age: 34,
                        document: 'CC 000000000',
                        phone: '300 000 0000',
                        email: 'ana@ejemplo.test',
                    }}
                />
                <NoteText
                    className="rounded-lg bg-muted/60 p-3 text-sm"
                    body={
                        '## Motivo\nDolor lumbar desde hace **tres días**.\n### Plan\n- Reposo relativo\n- Control en dos semanas'
                    }
                />
            </div>
        </Frame>
    );
}
