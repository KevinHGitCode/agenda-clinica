import { CheckCheck, CircleCheck, Clock, UserX } from 'lucide-react';

/** Las cancelled no llegan a la agenda. Las horas son minutos desde medianoche. */
export const statuses = {
    scheduled: {
        label: 'Programada',
        icon: Clock,
        color: 'bg-[#bccbf5] text-[#1c2f6b]',
    },
    confirmed: {
        label: 'Confirmada',
        icon: CheckCheck,
        color: 'bg-[#a9d9d3] text-[#0b3f3a]',
    },
    attended: {
        label: 'Atendida',
        icon: CircleCheck,
        color: 'bg-[#b9deb9] text-[#14432a]',
    },
    no_show: {
        label: 'No asistió',
        icon: UserX,
        color: 'bg-[#f5d597] text-[#5a3803]',
    },
};

export type Appointment = {
    id: number;
    patient_id: number;
    patient: string;
    doctor_id: number;
    service_id: number;
    service: string;
    status: keyof typeof statuses;
    start: number;
    end: number;
};

export type Column = {
    id: number;
    name: string;
    specialty: string;
    windows: [number, number][];
    gaps: [number, number][];
    appointments: Appointment[];
};

export type Doctor = {
    id: number;
    name: string;
    services: { id: number; name: string; duration: number }[];
};

export const time = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
