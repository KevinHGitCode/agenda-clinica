import { Head, Link, usePage } from "@inertiajs/react";
import { Calendar, Check, Clock, TriangleAlert } from "lucide-react";
import Heading from "@/components/heading";
import { Button } from "@/components/ui/button";
import { statuses } from "@/pages/agenda/types";
import { dashboard } from "@/routes";
import { index as agenda } from "@/routes/agenda";
import { show } from "@/routes/patients";

type Props = {
    date: string;
    stats: {
        today: number;
        unconfirmed: number;
        attended: number;
        noShows: number;
    };
    nextId: number | null;
    appointments: {
        id: number;
        patient_id: number;
        patient: string;
        service: string;
        doctor: string;
        site: string;
        time: string;
        status: keyof typeof statuses;
    }[];
};

export default function Dashboard({
    date,
    stats,
    nextId,
    appointments,
}: Props) {
    const { user } = usePage().props.auth;
    const next = appointments.find((a) => a.id === nextId);

    const today = new Intl.DateTimeFormat("es-CO", {
        timeZone: "UTC",
        weekday: "long",
        day: "numeric",
        month: "long",
    }).format(new Date(`${date}T12:00:00Z`));

    const cards = [
        { label: "Citas de hoy", value: stats.today, icon: Calendar },
        { label: "Por confirmar", value: stats.unconfirmed, icon: Clock },
        { label: "Atendidas hoy", value: stats.attended, icon: Check },
        {
            label: "Ausentes esta semana",
            value: stats.noShows,
            icon: TriangleAlert,
        },
    ];

    return (
        <>
            <Head title="Inicio" />

            <div className="space-y-4 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title={`Hola, ${user.name}`}
                        description={`Hoy es ${today}`}
                    />
                    <Button asChild>
                        <Link href={agenda()}>
                            <Calendar /> Ver agenda
                        </Link>
                    </Button>
                </div>

                <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {cards.map(({ label, value, icon: Icon }) => (
                        <li
                            key={label}
                            className="flex items-center gap-3 rounded-xl border bg-card p-4"
                        >
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                                <Icon aria-hidden="true" className="size-5" />
                            </span>
                            <span>
                                <b className="block text-2xl leading-tight">
                                    {value}
                                </b>
                                <span className="text-sm text-muted-foreground">
                                    {label}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>

                {next && (
                    <div className="rounded-xl bg-primary p-4 text-primary-foreground">
                        <p className="text-sm opacity-85">Próxima cita</p>
                        <p className="text-lg font-semibold">
                            {next.time} · {next.patient}
                        </p>
                        <p className="text-sm opacity-85">
                            {next.service} · {next.doctor} · {next.site}
                        </p>
                    </div>
                )}

                <section
                    aria-label="Citas de hoy"
                    className="rounded-xl border bg-card"
                >
                    {appointments.length === 0 ? (
                        <p className="p-8 text-center text-muted-foreground">
                            No hay citas hoy.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {appointments.map((a) => {
                                const {
                                    label,
                                    icon: Icon,
                                    color,
                                } = statuses[a.status];

                                return (
                                    <li key={a.id}>
                                        <Link
                                            href={show(a.patient_id)}
                                            className="flex items-center gap-3 p-4 hover:bg-accent"
                                        >
                                            <b className="w-14 shrink-0">
                                                {a.time}
                                            </b>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium">
                                                    {a.patient}
                                                </span>
                                                <span className="block truncate text-sm text-muted-foreground">
                                                    {a.service} · {a.doctor}
                                                </span>
                                            </span>
                                            <span
                                                className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${color}`}
                                            >
                                                <Icon
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                {label}
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: "Inicio",
            href: dashboard(),
        },
    ],
};
