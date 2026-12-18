import { Form, Head } from '@inertiajs/react';
import { Contact, ShieldCheck, Stethoscope } from 'lucide-react';
import DemoLoginController from '@/actions/App/Http/Controllers/DemoLoginController';
import InputError from '@/components/input-error';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    demo: boolean;
};

const demoRoles = [
    { role: 'admin', label: 'Administrador', icon: ShieldCheck },
    { role: 'reception', label: 'Recepción', icon: Contact },
    { role: 'doctor', label: 'Médico', icon: Stethoscope },
] as const;

export default function Login({ status, canResetPassword, demo }: Props) {
    return (
        <>
            <Head title="Ingresar" />

            {status && (
                <div className="text-center text-sm font-medium text-green-700">
                    {status}
                </div>
            )}

            {demo && (
                <section aria-label="Acceso de demostración">
                    <p className="mb-2 text-center text-sm text-muted-foreground">
                        Prueba la demo como
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                        {demoRoles.map(({ role, label, icon: Icon }) => (
                            <Form
                                key={role}
                                {...DemoLoginController.form(role)}
                            >
                                {({ processing }) => (
                                    <Button
                                        variant="outline"
                                        className="h-auto w-full flex-col py-3"
                                        disabled={processing}
                                    >
                                        <Icon className="size-5 text-primary" />
                                        {label}
                                    </Button>
                                )}
                            </Form>
                        ))}
                    </div>
                </section>
            )}

            <PasskeyVerify
                label="Ingresar con llave de acceso"
                loadingLabel="Verificando..."
                separator="o con tu correo"
            />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-5">
                        <div className="grid gap-2">
                            <Label htmlFor="email">Correo</Label>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                required
                                autoFocus
                                autoComplete="email"
                                placeholder="tu@correo.com"
                            />
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center">
                                <Label htmlFor="password">Contraseña</Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="ml-auto text-sm"
                                    >
                                        ¿La olvidaste?
                                    </TextLink>
                                )}
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center space-x-3">
                            <Checkbox id="remember" name="remember" />
                            <Label htmlFor="remember">Recordarme</Label>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={processing}
                            data-test="login-button"
                        >
                            {processing && <Spinner />}
                            Ingresar
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Ingresa a Agendia',
    description: 'Agenda de citas para consultorios',
};
