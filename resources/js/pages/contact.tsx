import { Head, Link } from '@inertiajs/react';
import { Github, Instagram, Linkedin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Wordmark from '@/components/wordmark';
import { home } from '@/routes';

// Un perfil sin dirección no se muestra.
const profiles = [
    { name: 'LinkedIn', icon: Linkedin, url: '' },
    { name: 'GitHub', icon: Github, url: 'https://github.com/KevinHGitCode' },
    { name: 'Instagram', icon: Instagram, url: '' },
].filter((profile) => profile.url !== '');

export default function Contact() {
    return (
        <>
            <Head title="Obtener el sistema" />

            <div className="flex min-h-svh flex-col bg-background">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-6">
                    <Link href={home()} aria-label="Volver al inicio">
                        <Wordmark className="text-4xl" />
                    </Link>
                    <Button variant="outline" asChild>
                        <Link href={home()}>Volver</Link>
                    </Button>
                </header>

                <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
                    <img
                        src="/images/doodles/timbre.webp"
                        alt=""
                        className="w-28"
                    />
                    <h1 className="text-3xl font-bold text-balance md:text-4xl">
                        Lleva Amis a tu consultorio
                    </h1>
                    <p className="text-muted-foreground">
                        El sistema está a la venta. Escríbeme y conversamos
                        sobre lo que necesita tu consultorio.
                    </p>
                    <ul className="mt-4 grid w-full gap-3">
                        {profiles.map(({ name, icon: Icon, url }) => (
                            <li key={name}>
                                <Button
                                    variant="outline"
                                    size="lg"
                                    className="w-full"
                                    asChild
                                >
                                    <a
                                        href={url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Icon aria-hidden="true" />
                                        {name}
                                    </a>
                                </Button>
                            </li>
                        ))}
                    </ul>
                </main>
            </div>
        </>
    );
}
