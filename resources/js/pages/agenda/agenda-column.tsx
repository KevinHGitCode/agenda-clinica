import { statuses, time } from './types';
import type { Appointment, Column } from './types';

export const PX = 2; // alto en píxeles de cada minuto

export type Slot = { start: number; end: number; past: boolean };

/** Un médico en la rejilla. La usan la agenda y, con datos de ejemplo, la portada. */
export function AgendaColumn({
    column,
    slots,
    from,
    to,
    current,
    first,
    onBook,
    onSelect,
}: {
    column: Pick<Column, 'name' | 'specialty' | 'appointments'>;
    slots: Slot[];
    from: number;
    to: number;
    current: number | null;
    first: boolean;
    onBook?: (start: number) => void;
    onSelect?: (appointment: Appointment) => void;
}) {
    return (
        <section aria-label={column.name} className="min-w-44 flex-1">
            <h2 className="h-12 text-center leading-tight">
                <span className="block font-semibold">{column.name}</span>
                <span className="text-xs text-muted-foreground">
                    {column.specialty}
                </span>
            </h2>
            <div
                className="relative rounded-lg bg-muted/50"
                style={{ height: (to - from) * PX }}
            >
                {current !== null && (
                    <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute -inset-x-1 z-[5] h-px bg-[#e8837a] ${first ? 'before:absolute before:-top-[3px] before:left-0 before:size-[7px] before:rounded-full before:bg-[#e8837a]' : ''}`}
                        style={{ top: (current - from) * PX }}
                    />
                )}
                {slots.map(({ start, end, past }) => (
                    <button
                        key={start}
                        type="button"
                        disabled={past}
                        onClick={() => onBook?.(start)}
                        className="absolute inset-x-1 cursor-pointer overflow-hidden rounded-lg border border-dashed border-primary/40 bg-primary/5 px-2 text-left text-xs text-primary hover:bg-primary/10 disabled:cursor-default disabled:border-border disabled:bg-transparent disabled:text-muted-foreground/60"
                        style={{
                            top: (start - from) * PX + 2,
                            height: (end - start) * PX - 4,
                        }}
                    >
                        {past ? '' : '+ '}Libre {time(start)}
                    </button>
                ))}
                {column.appointments.map((a) => {
                    const status = statuses[a.status];
                    const Icon = status.icon;

                    return (
                        <button
                            key={a.id}
                            type="button"
                            onClick={() => onSelect?.(a)}
                            aria-label={`${a.patient}, ${time(a.start)}, ${status.label}`}
                            className={`absolute inset-x-1 z-10 flex cursor-pointer items-start gap-2 overflow-hidden rounded-xl px-2 py-0.5 text-left text-sm leading-tight ${status.color}`}
                            style={{
                                top: (a.start - from) * PX + 2,
                                height: (a.end - a.start) * PX - 4,
                            }}
                        >
                            <span className="min-w-0 flex-1">
                                <b className="block truncate">{a.patient}</b>
                                {a.end - a.start >= 20 && (
                                    <span className="block truncate text-xs opacity-85">
                                        {a.service} · {time(a.start)}
                                    </span>
                                )}
                            </span>
                            <Icon className="mt-0.5 size-4 shrink-0" />
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
