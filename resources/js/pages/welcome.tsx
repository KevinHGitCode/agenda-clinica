import { Head, Link } from '@inertiajs/react';
import { BellRing, CalendarCheck, Stethoscope } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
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

export default function Welcome({ demo }: { demo: boolean }) {
    return (
        <>
            <Head title="Citas para consultorios" />

            <div className="flex min-h-svh flex-col bg-background">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-6">
                    <span className="flex items-center gap-2">
                        <AppLogoIcon className="size-7 fill-current text-primary" />
                        <span className="font-brand text-3xl font-bold">
                            Amis
                        </span>
                        <span className="text-sm font-normal text-muted-foreground">
                            tu recepcionista
                        </span>
                    </span>
                    <Button variant="outline" asChild>
                        <Link href={login()}>Ingresar</Link>
                    </Button>
                </header>

                <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-12 p-6">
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
