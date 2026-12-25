import { Link } from '@inertiajs/react';
import { Check, Clock } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import Wordmark from '@/components/wordmark';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

// Ilustración del panel: citas inventadas, solo decorativas.
const sample = [
    ['08:00', 'Consulta', 'bg-[#b9deb9] text-[#14432a]', Check],
    ['08:30', 'Control', 'bg-[#a9d9d3] text-[#0b3f3a]', Check],
    ['09:00', 'Terapia', 'bg-[#bccbf5] text-[#1c2f6b]', Clock],
] as const;

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="grid min-h-svh bg-background lg:grid-cols-2">
            <aside
                aria-hidden="true"
                className="hidden flex-col justify-center gap-8 bg-[#0d5c56] p-12 text-white lg:flex"
            >
                <div>
                    <Wordmark className="text-6xl [&_svg]:text-white" />
                    <p className="mt-2 font-brand text-2xl text-white/80">
                        tu recepcionista
                    </p>
                    <p className="mt-2 max-w-sm text-white/80">
                        Citas sin cruces, recordatorios automáticos y la ficha
                        de cada paciente en un solo lugar.
                    </p>
                </div>
                <ul className="max-w-sm space-y-3">
                    {sample.map(([time, service, color, Icon]) => (
                        <li
                            key={time}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 ${color}`}
                        >
                            <b>{time}</b>
                            <span className="flex-1">{service}</span>
                            <Icon className="size-4" />
                        </li>
                    ))}
                    <li className="rounded-xl border border-dashed border-white/40 px-4 py-3 text-white/80">
                        + Libre 09:45
                    </li>
                </ul>
            </aside>

            <main className="flex items-center justify-center p-6 md:p-10">
                <div className="flex w-full max-w-sm flex-col gap-6">
                    <div className="flex flex-col items-center gap-3 text-center">
                        <Link href={home()} aria-label="Inicio">
                            <AppLogoIcon className="size-10 fill-current text-primary" />
                        </Link>
                        <h1 className="text-xl font-semibold">{title}</h1>
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    </div>
                    {children}
                </div>
            </main>
        </div>
    );
}
