import { Form, Head, Link } from '@inertiajs/react';
import { BellRing, CalendarCheck, Stethoscope } from 'lucide-react';
import DemoLoginController from '@/actions/App/Http/Controllers/DemoLoginController';
import {
    AgendaPreview,
    ConsultationPreview,
} from '@/components/landing-preview';
import { Button } from '@/components/ui/button';
import Wordmark from '@/components/wordmark';
import { login } from '@/routes';

const features = [
    {
        icon: CalendarCheck,
        title: 'Agenda sin cruces',
        text: 'Horarios por médico y sede, con las horas libres a la vista.',
    },
    {
        icon: BellRing,
        title: 'Recordatorios',
        text: 'Un correo antes de cada cita para reducir las inasistencias.',
    },
    {
        icon: Stethoscope,
        title: 'Consulta externa',
        text: 'El médico atiende su fila y deja la nota en el mismo lugar.',
    },
];

const roles = [
    {
        role: 'reception',
        avatar: 'recepcion',
        title: 'Recepción',
        text: 'Agenda, confirma llegadas y encuentra a cada paciente al instante.',
    },
    {
        role: 'doctor',
        avatar: 'perez',
        title: 'Médico',
        text: 'Ve su fila del día, sus notas anteriores y escribe sin perder nada.',
    },
    {
        role: 'admin',
        avatar: 'admin',
        title: 'Administrador',
        text: 'Gestiona médicos, sedes y usuarios, y saca los reportes.',
    },
] as const;

export default function Welcome({ demo }: { demo: boolean }) {
    return (
        <>
            <Head title="Citas para consultorios" />

            <div className="flex min-h-svh flex-col bg-background">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-6">
                    <span className="flex items-baseline gap-3">
                        <Wordmark className="text-4xl" />
                        <span className="font-brand text-xl text-muted-foreground">
                            tu recepcionista
                        </span>
                    </span>
                    <Button variant="outline" asChild>
                        <Link href={login()}>Ingresar</Link>
                    </Button>
                </header>

                <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-16 p-6">
                    <section className="grid items-center gap-8 text-center md:grid-cols-[1fr_auto] md:text-left">
                        <div>
                            <h1 className="text-3xl font-bold text-balance md:text-5xl">
                                Las citas de tu consultorio, sin cruces
                            </h1>
                            <p className="mt-4 text-muted-foreground md:text-lg">
                                Agenda, pacientes y consulta en un solo lugar
                                para consultorios y clínicas pequeñas.
                            </p>
                            <Button size="lg" className="mt-8" asChild>
                                <Link href={login()}>
                                    {demo ? 'Probar la demo' : 'Ingresar'}
                                </Link>
                            </Button>
                        </div>
                        {/* Se dibujó sobre blanco: el óvalo claro la conserva igual en modo oscuro. */}
                        <div className="order-first mx-auto rounded-full bg-white p-8 md:order-none md:p-12">
                            <img
                                src="/images/recepcionista.svg"
                                alt="Dibujo de la recepcionista de Amis, sonriente"
                                width={664}
                                height={970}
                                className="h-44 w-auto md:h-80"
                            />
                        </div>
                    </section>

                    <section className="space-y-4">
                        <h2 className="text-center text-2xl font-bold text-balance">
                            El día completo, de un vistazo
                        </h2>
                        <AgendaPreview />
                    </section>

                    <section className="grid items-center gap-8 md:grid-cols-2">
                        <div className="text-center md:text-left">
                            <h2 className="text-2xl font-bold text-balance">
                                La consulta, sin papeles
                            </h2>
                            <p className="mt-3 text-muted-foreground">
                                El médico ve los datos del paciente y deja su
                                nota con formato. El borrador se guarda solo
                                mientras escribe.
                            </p>
                        </div>
                        <ConsultationPreview />
                    </section>

                    <section className="space-y-4">
                        <h2 className="text-center text-2xl font-bold">
                            Para cada quien
                        </h2>
                        <ul className="grid gap-4 md:grid-cols-3">
                            {roles.map(({ role, avatar, title, text }) => (
                                <li
                                    key={role}
                                    className="flex flex-col items-center rounded-xl border bg-card p-6 text-center"
                                >
                                    <img
                                        src={`/images/avatars/${avatar}.jpg`}
                                        alt=""
                                        width={320}
                                        height={320}
                                        className="size-28 rounded-full"
                                    />
                                    <h3 className="mt-4 font-semibold">
                                        {title}
                                    </h3>
                                    <p className="mt-1 flex-1 text-sm text-muted-foreground">
                                        {text}
                                    </p>
                                    {demo && (
                                        <Form
                                            {...DemoLoginController.form(role)}
                                            className="mt-4"
                                        >
                                            {({ processing }) => (
                                                <Button
                                                    variant="outline"
                                                    disabled={processing}
                                                >
                                                    Entrar como{' '}
                                                    {title.toLowerCase()}
                                                </Button>
                                            )}
                                        </Form>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>

                    <ul className="grid gap-4 md:grid-cols-3">
                        {features.map(({ icon: Icon, title, text }) => (
                            <li
                                key={title}
                                className="rounded-xl border bg-card p-6"
                            >
                                <span className="mb-4 flex size-11 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                                    <Icon
                                        aria-hidden="true"
                                        className="size-5"
                                    />
                                </span>
                                <h2 className="font-semibold">{title}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {text}
                                </p>
                            </li>
                        ))}
                    </ul>
                </main>

                <footer className="p-6 text-center text-sm text-muted-foreground">
                    Proyecto de portafolio. Todos los datos son ficticios.
                </footer>
            </div>
        </>
    );
}
