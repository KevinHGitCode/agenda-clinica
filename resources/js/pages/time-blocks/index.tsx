import { Form, Head, router } from '@inertiajs/react';
import { CalendarOff, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import TimeBlockController from '@/actions/App/Http/Controllers/TimeBlockController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index } from '@/routes/time-blocks';

type Block = {
    id: number;
    starts_at: string;
    ends_at: string;
    reason: string | null;
    doctor: string | null;
    site: string | null;
};

type Option = { id: number; name: string };

type Props = {
    blocks: Block[];
    doctors: Option[];
    sites: Option[];
    timezone: string;
};

export default function TimeBlocks({
    blocks,
    doctors,
    sites,
    timezone,
}: Props) {
    const [creating, setCreating] = useState(false);

    const format = new Intl.DateTimeFormat('es-CO', {
        timeZone: timezone,
        dateStyle: 'medium',
        timeStyle: 'short',
    });

    return (
        <>
            <Head title="Bloqueos" />

            <div className="p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Bloqueos"
                        description="Festivos, vacaciones y cierres en los que no se agenda"
                    />
                    <Button onClick={() => setCreating(true)}>
                        <Plus /> Nuevo bloqueo
                    </Button>
                </div>

                {blocks.length === 0 ? (
                    <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                        No hay bloqueos próximos.
                    </p>
                ) : (
                    <ul className="divide-y rounded-xl border bg-card">
                        {blocks.map((block) => (
                            <li
                                key={block.id}
                                className="flex flex-wrap items-center gap-3 p-4"
                            >
                                <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                                    <CalendarOff className="size-5" />
                                </span>
                                <div className="min-w-48 flex-1">
                                    <p className="font-medium">
                                        {block.reason}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {format.format(
                                            new Date(block.starts_at),
                                        )}{' '}
                                        →{' '}
                                        {format.format(new Date(block.ends_at))}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {block.doctor ?? 'Todos los médicos'} ·{' '}
                                        {block.site ?? 'Todas las sedes'}
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`Eliminar ${block.reason}`}
                                    onClick={() =>
                                        confirm(
                                            `¿Eliminar el bloqueo "${block.reason}"?`,
                                        ) &&
                                        router.delete(
                                            TimeBlockController.destroy.url(
                                                block.id,
                                            ),
                                            { preserveScroll: true },
                                        )
                                    }
                                >
                                    <Trash2 /> Eliminar
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <Dialog open={creating} onOpenChange={setCreating}>
                <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Nuevo bloqueo</DialogTitle>
                        <DialogDescription>
                            Sin horas, se bloquean los días completos.
                        </DialogDescription>
                    </DialogHeader>

                    <Form
                        {...TimeBlockController.store.form()}
                        onSuccess={() => setCreating(false)}
                        className="grid gap-4 sm:grid-cols-2"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-2 sm:col-span-2">
                                    <Label htmlFor="reason">Motivo</Label>
                                    <Input
                                        id="reason"
                                        name="reason"
                                        placeholder="Festivo, vacaciones, fumigación…"
                                        required
                                    />
                                    <InputError message={errors.reason} />
                                </div>
                                <OptionSelect
                                    name="doctor_id"
                                    label="Médico"
                                    all="Todos los médicos"
                                    options={doctors}
                                    error={errors.doctor_id}
                                />
                                <OptionSelect
                                    name="site_id"
                                    label="Sede"
                                    all="Todas las sedes"
                                    options={sites}
                                    error={errors.site_id}
                                />
                                {(
                                    [
                                        ['date_from', 'Desde', 'date', true],
                                        ['date_to', 'Hasta', 'date', true],
                                        [
                                            'start_time',
                                            'Hora inicial (opcional)',
                                            'time',
                                            false,
                                        ],
                                        [
                                            'end_time',
                                            'Hora final (opcional)',
                                            'time',
                                            false,
                                        ],
                                    ] as const
                                ).map(([name, label, type, required]) => (
                                    <div
                                        key={name}
                                        className="grid content-start gap-2"
                                    >
                                        <Label htmlFor={name}>{label}</Label>
                                        <Input
                                            id={name}
                                            name={name}
                                            type={type}
                                            required={required}
                                        />
                                        <InputError message={errors[name]} />
                                    </div>
                                ))}
                                <DialogFooter className="sm:col-span-2">
                                    <Button disabled={processing}>
                                        Guardar
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
}

function OptionSelect({
    name,
    label,
    all,
    options,
    error,
}: {
    name: string;
    label: string;
    all: string;
    options: Option[];
    error?: string;
}) {
    return (
        <div className="grid content-start gap-2">
            <Label htmlFor={name}>{label}</Label>
            <Select name={name} defaultValue="all">
                <SelectTrigger id={name} className="w-full">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">{all}</SelectItem>
                    {options.map((option) => (
                        <SelectItem
                            key={option.id}
                            value={option.id.toString()}
                        >
                            {option.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <InputError message={error} />
        </div>
    );
}

TimeBlocks.layout = {
    breadcrumbs: [{ title: 'Bloqueos', href: index() }],
};
