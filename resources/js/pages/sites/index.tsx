import { Form, Head, router } from '@inertiajs/react';
import { MapPin, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import SiteController from '@/actions/App/Http/Controllers/SiteController';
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
import { index } from '@/routes/sites';

type Site = {
    id: number;
    name: string;
    address: string | null;
    active: boolean;
};

export default function Sites({ sites }: { sites: Site[] }) {
    // undefined = cerrado, null = sede nueva
    const [editing, setEditing] = useState<Site | null | undefined>();

    const toggle = (site: Site) =>
        router.put(
            SiteController.update.url(site.id),
            { name: site.name, address: site.address, active: !site.active },
            { preserveScroll: true },
        );

    return (
        <>
            <Head title="Sedes" />

            <div className="p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Sedes"
                        description="Lugares donde se atienden las citas"
                    />
                    <Button onClick={() => setEditing(null)}>
                        <Plus /> Nueva sede
                    </Button>
                </div>

                {sites.length === 0 ? (
                    <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                        Todavía no hay sedes.
                    </p>
                ) : (
                    <ul className="divide-y rounded-xl border bg-card">
                        {sites.map((site) => (
                            <li
                                key={site.id}
                                className="flex flex-wrap items-center gap-3 p-4"
                            >
                                <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                                    <MapPin className="size-5" />
                                </span>
                                <div className="min-w-40 flex-1">
                                    <p className="font-medium">{site.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {site.address ?? 'Sin dirección'}
                                    </p>
                                </div>
                                <Badge
                                    variant={
                                        site.active ? 'secondary' : 'outline'
                                    }
                                >
                                    {site.active ? 'Activa' : 'Inactiva'}
                                </Badge>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditing(site)}
                                    aria-label={`Editar ${site.name}`}
                                >
                                    <Pencil /> Editar
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggle(site)}
                                    aria-label={`${site.active ? 'Desactivar' : 'Activar'} ${site.name}`}
                                >
                                    {site.active ? 'Desactivar' : 'Activar'}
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
                            {editing ? 'Editar sede' : 'Nueva sede'}
                        </DialogTitle>
                        <DialogDescription>
                            El nombre no puede repetirse.
                        </DialogDescription>
                    </DialogHeader>

                    <Form
                        {...(editing
                            ? SiteController.update.form(editing.id)
                            : SiteController.store.form())}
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
                                        maxLength={255}
                                        required
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="address">
                                        Dirección (opcional)
                                    </Label>
                                    <Input
                                        id="address"
                                        name="address"
                                        defaultValue={editing?.address ?? ''}
                                        maxLength={255}
                                    />
                                    <InputError message={errors.address} />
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

Sites.layout = {
    breadcrumbs: [{ title: 'Sedes', href: index() }],
};
