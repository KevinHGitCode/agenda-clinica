import { Form, Head, router } from '@inertiajs/react';
import { Clock, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import ServiceController from '@/actions/App/Http/Controllers/ServiceController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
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
import { index } from '@/routes/services';

type Service = {
    id: number;
    name: string;
    duration_minutes: number;
    price: string | null;
    active: boolean;
};

const money = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
});

export default function Services({ services }: { services: Service[] }) {
    // undefined = cerrado, null = servicio nuevo
    const [editing, setEditing] = useState<Service | null | undefined>();

    return (
        <>
            <Head title="Servicios" />

            <div className="p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Servicios"
                        description="Tipos de cita y cuánto duran"
                    />
                    <Button onClick={() => setEditing(null)}>
                        <Plus /> Nuevo servicio
                    </Button>
                </div>

                {services.length === 0 ? (
                    <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                        Todavía no hay servicios.
                    </p>
                ) : (
                    <ul className="divide-y rounded-xl border bg-card">
                        {services.map((service) => (
                            <li
                                key={service.id}
                                className="flex flex-wrap items-center gap-3 p-4"
                            >
                                <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                                    <Clock className="size-5" />
                                </span>
                                <div className="min-w-40 flex-1">
                                    <p className="font-medium">
                                        {service.name}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {service.duration_minutes} min
                                        {service.price !== null &&
                                            ` · ${money.format(Number(service.price))}`}
                                    </p>
                                </div>
                                <Badge
                                    variant={
                                        service.active ? 'secondary' : 'outline'
                                    }
                                >
                                    {service.active ? 'Activo' : 'Inactivo'}
                                </Badge>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditing(service)}
                                    aria-label={`Editar ${service.name}`}
                                >
                                    <Pencil /> Editar
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-24"
                                    onClick={() =>
                                        router.put(
                                            ServiceController.update.url(
                                                service.id,
                                            ),
                                            {
                                                ...service,
                                                active: !service.active,
                                            },
                                            { preserveScroll: true },
                                        )
                                    }
                                    aria-label={`${service.active ? 'Desactivar' : 'Activar'} ${service.name}`}
                                >
                                    {service.active ? 'Desactivar' : 'Activar'}
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <Dialog
                open={editing !== undefined}
                onOpenChange={(open) => !open && setEditing(undefined)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Editar servicio' : 'Nuevo servicio'}
                        </DialogTitle>
                        <DialogDescription>
                            Cada médico puede ajustar la duración después.
                        </DialogDescription>
                    </DialogHeader>

                    <Form
                        {...(editing
                            ? ServiceController.update.form(editing.id)
                            : ServiceController.store.form())}
                        onSuccess={() => setEditing(undefined)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="name">Nombre</Label>
                                    <Input
                                        id="name"
                                        name="name"
                                        defaultValue={editing?.name}
                                        required
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="duration_minutes">
                                        Duración en minutos
                                    </Label>
                                    <Input
                                        id="duration_minutes"
                                        name="duration_minutes"
                                        type="number"
                                        min={5}
                                        max={480}
                                        defaultValue={
                                            editing?.duration_minutes ?? 30
                                        }
                                        required
                                    />
                                    <InputError
                                        message={errors.duration_minutes}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="price">
                                        Precio (opcional)
                                    </Label>
                                    <Input
                                        id="price"
                                        name="price"
                                        type="number"
                                        min={0}
                                        step="any"
                                        defaultValue={editing?.price ?? ''}
                                    />
                                    <InputError message={errors.price} />
                                </div>
                                <DialogFooter>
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

Services.layout = {
    breadcrumbs: [{ title: 'Servicios', href: index() }],
};
