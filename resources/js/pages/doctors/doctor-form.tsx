import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import DoctorController from '@/actions/App/Http/Controllers/DoctorController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

export const days = [
    'Domingo',
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
];

type Schedule = {
    weekday: number;
    site_id: number;
    start_time: string;
    end_time: string;
};

export type Doctor = {
    id: number;
    name: string;
    specialty: string;
    active: boolean;
    services: { id: number; duration_minutes: number | null }[];
    schedules: Schedule[];
};

export type Service = {
    id: number;
    name: string;
    duration_minutes: number;
    active: boolean;
};

export type Site = { id: number; name: string; active: boolean };

export function DoctorForm({
    doctor,
    services,
    sites,
    onDone,
}: {
    doctor: Doctor;
    services: Service[];
    sites: Site[];
    onDone: () => void;
}) {
    const form = useForm({
        services: doctor.services.map((s) => ({
            id: s.id,
            duration_minutes: s.duration_minutes?.toString() ?? '',
        })),
        schedules: doctor.schedules.map((s, key) => ({ ...s, key })),
    });
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(DoctorController.update.url(doctor.id), {
            preserveScroll: true,
            onSuccess: onDone,
        });
    };

    const setMinutes = (id: number, duration_minutes: string) =>
        setData(
            'services',
            data.services.map((s) =>
                s.id === id ? { ...s, duration_minutes } : s,
            ),
        );

    const toggleService = (id: number, checked: boolean) =>
        setData(
            'services',
            checked
                ? [...data.services, { id, duration_minutes: '' }]
                : data.services.filter((s) => s.id !== id),
        );

    const setRow = (i: number, change: Partial<Schedule>) =>
        setData(
            'schedules',
            data.schedules.map((row, n) =>
                n === i ? { ...row, ...change } : row,
            ),
        );

    return (
        <form onSubmit={submit} className="space-y-6">
            <fieldset className="space-y-2">
                <legend className="mb-2 font-medium">Servicios</legend>
                {services
                    .filter(
                        (s) =>
                            s.active ||
                            data.services.some((d) => d.id === s.id),
                    )
                    .map((service) => {
                        const i = data.services.findIndex(
                            (d) => d.id === service.id,
                        );

                        return (
                            <div key={service.id}>
                                <div className="flex items-center gap-3">
                                    <label className="flex flex-1 items-center gap-2 text-sm">
                                        <Checkbox
                                            checked={i >= 0}
                                            onCheckedChange={(checked) =>
                                                toggleService(
                                                    service.id,
                                                    checked === true,
                                                )
                                            }
                                        />
                                        {service.name}
                                    </label>
                                    <Input
                                        type="number"
                                        min={5}
                                        max={480}
                                        className="w-28"
                                        disabled={i < 0}
                                        placeholder={`${service.duration_minutes} min`}
                                        aria-label={`Minutos de ${service.name}`}
                                        value={
                                            data.services[i]
                                                ?.duration_minutes ?? ''
                                        }
                                        onChange={(e) =>
                                            setMinutes(
                                                service.id,
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <InputError
                                    message={
                                        errors[`services.${i}.duration_minutes`]
                                    }
                                />
                            </div>
                        );
                    })}
            </fieldset>

            <fieldset className="space-y-3">
                <legend className="mb-2 font-medium">Horario semanal</legend>
                {data.schedules.map((row, i) => (
                    <div key={row.key}>
                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                value={row.weekday.toString()}
                                onValueChange={(v) =>
                                    setRow(i, { weekday: Number(v) })
                                }
                            >
                                <SelectTrigger
                                    className="w-36"
                                    aria-label="Día"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {days.map((day, n) => (
                                        <SelectItem
                                            key={day}
                                            value={n.toString()}
                                        >
                                            {day}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={row.site_id.toString()}
                                onValueChange={(v) =>
                                    setRow(i, { site_id: Number(v) })
                                }
                            >
                                <SelectTrigger
                                    className="w-40"
                                    aria-label="Sede"
                                >
                                    <SelectValue placeholder="Sede" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sites
                                        .filter(
                                            (s) =>
                                                s.active ||
                                                s.id === row.site_id,
                                        )
                                        .map((s) => (
                                            <SelectItem
                                                key={s.id}
                                                value={s.id.toString()}
                                            >
                                                {s.name}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                            <Input
                                type="time"
                                className="w-32"
                                aria-label="Desde"
                                value={row.start_time}
                                onChange={(e) =>
                                    setRow(i, { start_time: e.target.value })
                                }
                                required
                            />
                            <Input
                                type="time"
                                className="w-32"
                                aria-label="Hasta"
                                value={row.end_time}
                                onChange={(e) =>
                                    setRow(i, { end_time: e.target.value })
                                }
                                required
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Quitar franja"
                                onClick={() =>
                                    setData(
                                        'schedules',
                                        data.schedules.filter(
                                            (_, n) => n !== i,
                                        ),
                                    )
                                }
                            >
                                <Trash2 />
                            </Button>
                        </div>
                        <InputError
                            message={
                                errors[`schedules.${i}.site_id`] ??
                                errors[`schedules.${i}.start_time`] ??
                                errors[`schedules.${i}.end_time`]
                            }
                        />
                    </div>
                ))}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        setData('schedules', [
                            ...data.schedules,
                            {
                                key: Date.now(),
                                weekday: 1,
                                site_id: sites.find((s) => s.active)?.id ?? 0,
                                start_time: '08:00',
                                end_time: '12:00',
                            },
                        ])
                    }
                >
                    <Plus /> Agregar franja
                </Button>
            </fieldset>

            <DialogFooter>
                <Button disabled={form.processing}>Guardar</Button>
            </DialogFooter>
        </form>
    );
}
