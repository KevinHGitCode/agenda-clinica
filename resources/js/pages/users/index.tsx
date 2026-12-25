import { Form, Head, router, usePage } from '@inertiajs/react';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/UserController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index } from '@/routes/users';

const roles = {
    admin: 'Administrador',
    doctor: 'Médico',
    reception: 'Recepción',
};

type Role = keyof typeof roles;

type Row = {
    id: number;
    name: string;
    email: string;
    role: Role | null;
    active: boolean;
    site_id: number | null;
    site: string | null;
    specialty: string | null;
};

type Site = { id: number; name: string; active: boolean };

const initials = (name: string) =>
    name
        .split(' ')
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join('');

export default function Users({
    users,
    sites,
}: {
    users: Row[];
    sites: Site[];
}) {
    const { auth } = usePage().props;
    // undefined = cerrado, null = usuario nuevo
    const [editing, setEditing] = useState<Row | null | undefined>();

    return (
        <>
            <Head title="Usuarios" />

            <div className="p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Usuarios"
                        description="Quién entra al sistema y con qué rol"
                    />
                    <Button onClick={() => setEditing(null)}>
                        <Plus /> Nuevo usuario
                    </Button>
                </div>

                <ul className="divide-y rounded-xl border bg-card">
                    {users.map((user) => (
                        <li
                            key={user.id}
                            className="flex flex-wrap items-center gap-3 p-4"
                        >
                            <span
                                aria-hidden="true"
                                className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                            >
                                {initials(user.name)}
                            </span>
                            <div className="min-w-48 flex-1">
                                <p className="font-medium">{user.name}</p>
                                <p className="text-sm text-muted-foreground">
                                    {[user.email, user.specialty, user.site]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                            </div>
                            <Badge variant="secondary">
                                {user.role ? roles[user.role] : 'Sin rol'}
                            </Badge>
                            {!user.active && (
                                <Badge variant="outline">Inactivo</Badge>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditing(user)}
                                aria-label={`Editar ${user.name}`}
                            >
                                <Pencil /> Editar
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-24"
                                disabled={user.id === auth.user.id}
                                onClick={() =>
                                    router.patch(
                                        UserController.toggle.url(user.id),
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                aria-label={`${user.active ? 'Desactivar' : 'Activar'} ${user.name}`}
                            >
                                {user.active ? 'Desactivar' : 'Activar'}
                            </Button>
                        </li>
                    ))}
                </ul>
            </div>

            <Dialog
                open={editing !== undefined}
                onOpenChange={(open) => !open && setEditing(undefined)}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Editar usuario' : 'Nuevo usuario'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing
                                ? 'Deja la contraseña vacía para no cambiarla.'
                                : 'Entrégale la contraseña inicial a la persona.'}
                        </DialogDescription>
                    </DialogHeader>
                    {editing !== undefined && (
                        <UserForm
                            key={editing?.id ?? 'new'}
                            user={editing}
                            sites={sites}
                            onDone={() => setEditing(undefined)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

function UserForm({
    user,
    sites,
    onDone,
}: {
    user: Row | null;
    sites: Site[];
    onDone: () => void;
}) {
    const [role, setRole] = useState<string>(user?.role ?? '');

    return (
        <Form
            {...(user
                ? UserController.update.form(user.id)
                : UserController.store.form())}
            onSuccess={onDone}
            className="space-y-4"
        >
            {({ processing, errors }) => (
                <>
                    <div className="grid gap-2">
                        <Label htmlFor="name">Nombre</Label>
                        <Input
                            id="name"
                            name="name"
                            defaultValue={user?.name}
                            required
                        />
                        <InputError message={errors.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="email">Correo</Label>
                        <Input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="off"
                            defaultValue={user?.email}
                            required
                        />
                        <InputError message={errors.email} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="role">Rol</Label>
                        <Select
                            name="role"
                            value={role}
                            onValueChange={setRole}
                        >
                            <SelectTrigger id="role" className="w-full">
                                <SelectValue placeholder="Elige un rol" />
                            </SelectTrigger>
                            <SelectContent>
                                {Object.entries(roles).map(([value, label]) => (
                                    <SelectItem key={value} value={value}>
                                        {label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors.role} />
                    </div>
                    {role === 'reception' && (
                        <div className="grid gap-2">
                            <Label htmlFor="site_id">Sede</Label>
                            <Select
                                name="site_id"
                                defaultValue={user?.site_id?.toString()}
                            >
                                <SelectTrigger id="site_id" className="w-full">
                                    <SelectValue placeholder="Elige una sede" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sites
                                        .filter(
                                            (s) =>
                                                s.active ||
                                                s.id === user?.site_id,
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
                            <InputError message={errors.site_id} />
                        </div>
                    )}
                    {role === 'doctor' && (
                        <div className="grid gap-2">
                            <Label htmlFor="specialty">Especialidad</Label>
                            <Input
                                id="specialty"
                                name="specialty"
                                defaultValue={user?.specialty ?? ''}
                                required
                            />
                            <InputError message={errors.specialty} />
                        </div>
                    )}
                    <div className="grid gap-2">
                        <Label htmlFor="password">Contraseña</Label>
                        <PasswordInput
                            id="password"
                            name="password"
                            autoComplete="new-password"
                            required={!user}
                        />
                        <InputError message={errors.password} />
                    </div>
                    <DialogFooter>
                        <Button disabled={processing}>Guardar</Button>
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}

Users.layout = {
    breadcrumbs: [{ title: 'Usuarios', href: index() }],
};
