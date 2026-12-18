import { Head, router, usePage } from '@inertiajs/react';
import { Download, FileText } from 'lucide-react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index } from '@/routes/reports';

type Type = 'appointments' | 'absences' | 'occupancy' | 'income';

type Props = {
    filters: {
        type: Type;
        from: string;
        to: string;
        doctor: number | null;
        site: number | null;
    };
    report: {
        title: string;
        columns: string[];
        rows: (string | number)[][];
        total: number;
        stats: { label: string; value: string }[];
        chart: {
            title: string;
            bars: { label: string; value: number; text: string }[];
        };
    };
    types: Type[];
    doctors: { id: number; name: string }[];
    sites: { id: number; name: string }[];
};

const names: Record<Type, string> = {
    appointments: 'Citas',
    absences: 'Inasistencias',
    occupancy: 'Ocupación',
    income: 'Ingresos estimados',
};

const notes: Partial<Record<Type, string>> = {
    occupancy:
        'Se calcula con los horarios actuales; si cambiaron, los periodos anteriores son aproximados.',
    income: 'Es una estimación con el precio actual de cada servicio, no un dato contable.',
};

export default function Reports({
    filters,
    report,
    types,
    doctors,
    sites,
}: Props) {
    const { errors } = usePage().props;

    const query = (change: Partial<Props['filters']>) =>
        Object.fromEntries(
            Object.entries({ ...filters, ...change }).filter(
                ([, value]) => value !== null,
            ),
        ) as Record<string, string | number>;

    const apply = (change: Partial<Props['filters']>) =>
        router.get(index.url(), query(change), {
            preserveState: true,
            preserveScroll: true,
        });

    const download = (format: string) =>
        index.url({ query: { ...query({}), format } });

    const max = Math.max(1, ...report.chart.bars.map((bar) => bar.value));

    return (
        <>
            <Head title="Reportes" />

            <div className="space-y-4 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Reportes"
                        description="Filtra, revisa y descarga"
                    />
                    <div className="flex gap-2">
                        {/* Enlaces normales: son descargas, no visitas de Inertia. */}
                        <Button asChild>
                            <a href={download('pdf')}>
                                <FileText /> PDF
                            </a>
                        </Button>
                        <Button variant="outline" asChild>
                            <a href={download('csv')}>
                                <Download /> CSV
                            </a>
                        </Button>
                    </div>
                </div>

                {types.length > 1 && (
                    <nav
                        aria-label="Tipo de reporte"
                        className="flex flex-wrap gap-2"
                    >
                        {types.map((type) => (
                            <Button
                                key={type}
                                size="sm"
                                variant={
                                    type === filters.type
                                        ? 'default'
                                        : 'outline'
                                }
                                aria-current={type === filters.type}
                                onClick={() => apply({ type })}
                            >
                                {names[type]}
                            </Button>
                        ))}
                    </nav>
                )}

                <div className="flex flex-wrap items-end gap-3">
                    {(['from', 'to'] as const).map((field) => (
                        <div key={field} className="grid gap-1">
                            <Label htmlFor={field}>
                                {field === 'from' ? 'Desde' : 'Hasta'}
                            </Label>
                            <Input
                                id={field}
                                type="date"
                                className="w-40 bg-card"
                                value={filters[field]}
                                onChange={(e) =>
                                    e.target.value &&
                                    apply({ [field]: e.target.value })
                                }
                            />
                        </div>
                    ))}
                    <Filter
                        label="Médico"
                        all="Todos los médicos"
                        value={filters.doctor}
                        options={doctors}
                        onChange={(doctor) => apply({ doctor })}
                    />
                    <Filter
                        label="Sede"
                        all="Todas las sedes"
                        value={filters.site}
                        options={sites}
                        onChange={(site) => apply({ site })}
                    />
                </div>
                <InputError message={errors.to} />

                <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {report.stats.map((stat) => (
                        <li
                            key={stat.label}
                            className="rounded-xl border bg-card p-4"
                        >
                            <b className="block text-2xl leading-tight">
                                {stat.value}
                            </b>
                            <span className="text-sm text-muted-foreground">
                                {stat.label}
                            </span>
                        </li>
                    ))}
                </ul>

                {notes[filters.type] && (
                    <p className="text-sm text-muted-foreground">
                        {notes[filters.type]}
                    </p>
                )}

                {report.total === 0 ? (
                    <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
                        No hay datos con esos filtros.
                    </p>
                ) : (
                    <>
                        <figure className="rounded-xl border bg-card p-4">
                            <figcaption className="mb-3 font-medium">
                                {report.chart.title}
                            </figcaption>
                            <ul className="space-y-2">
                                {report.chart.bars.map((bar) => (
                                    <li
                                        key={bar.label}
                                        title={`${bar.label}: ${bar.text}`}
                                        className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 text-sm hover:bg-accent sm:grid-cols-[10rem_1fr_7rem]"
                                    >
                                        <span className="truncate">
                                            {bar.label}
                                        </span>
                                        <span className="border-l">
                                            <span
                                                className="block h-4 rounded-r bg-primary"
                                                style={{
                                                    width: `${(bar.value / max) * 100}%`,
                                                }}
                                            />
                                        </span>
                                        <span className="text-right tabular-nums">
                                            {bar.text}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </figure>

                        <div className="overflow-x-auto rounded-xl border bg-card">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b">
                                        {report.columns.map((column) => (
                                            <th
                                                key={column}
                                                scope="col"
                                                className="p-3 font-semibold whitespace-nowrap"
                                            >
                                                {column}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {report.rows.map((row, i) => (
                                        <tr key={i}>
                                            {row.map((value, n) => (
                                                <td
                                                    key={n}
                                                    className="p-3 tabular-nums"
                                                >
                                                    {typeof value === 'number'
                                                        ? value.toLocaleString(
                                                              'es-CO',
                                                          )
                                                        : value}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {report.total > report.rows.length && (
                            <p className="text-sm text-muted-foreground">
                                Se muestran {report.rows.length} de{' '}
                                {report.total} filas. Descarga el CSV para
                                verlas todas.
                            </p>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

function Filter({
    label,
    all,
    value,
    options,
    onChange,
}: {
    label: string;
    all: string;
    value: number | null;
    options: { id: number; name: string }[];
    onChange: (value: number | null) => void;
}) {
    return (
        <div className="grid gap-1">
            <Label htmlFor={label}>{label}</Label>
            <Select
                value={value === null ? 'all' : String(value)}
                onValueChange={(v) => onChange(v === 'all' ? null : Number(v))}
            >
                <SelectTrigger id={label} className="w-52 bg-card">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">{all}</SelectItem>
                    {options.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                            {option.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

Reports.layout = {
    breadcrumbs: [{ title: 'Reportes', href: index() }],
};
