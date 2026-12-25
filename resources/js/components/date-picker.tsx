import * as Popover from '@radix-ui/react-popover';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { es } from 'react-day-picker/locale';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// Las fechas viajan como 'AAAA-MM-DD'; aquí se arman en hora local para no correr el día.
const parse = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);

    return new Date(year, month - 1, day);
};

const format = (date: Date) =>
    [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part) => String(part).padStart(2, '0'))
        .join('-');

export default function DatePicker({
    value,
    onChange,
    id,
    label,
    className,
}: {
    value: string;
    onChange: (value: string) => void;
    id?: string;
    label?: string;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const selected = value ? parse(value) : undefined;
    const text = selected?.toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

    return (
        // modal: también funciona dentro de una ventana emergente.
        <Popover.Root open={open} onOpenChange={setOpen} modal>
            <Popover.Trigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    aria-label={label && `${label}: ${text ?? 'sin elegir'}`}
                    className={cn(
                        'justify-between bg-card font-normal',
                        className,
                    )}
                >
                    {text ?? 'Elige una fecha'}
                    <Calendar aria-hidden="true" className="text-primary" />
                </Button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    align="end"
                    sideOffset={6}
                    className="z-50 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
                >
                    <DayPicker
                        mode="single"
                        required
                        autoFocus
                        showOutsideDays
                        locale={es}
                        selected={selected}
                        defaultMonth={selected}
                        onSelect={(date) => {
                            onChange(format(date));
                            setOpen(false);
                        }}
                        components={{
                            Chevron: ({ orientation }) =>
                                orientation === 'left' ? (
                                    <ChevronLeft className="size-4" />
                                ) : (
                                    <ChevronRight className="size-4" />
                                ),
                        }}
                        classNames={{
                            months: 'relative',
                            month_caption:
                                'flex h-9 items-center justify-center font-heading font-semibold capitalize',
                            nav: 'absolute inset-x-0 top-0 flex justify-between',
                            button_previous:
                                'flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-accent',
                            button_next:
                                'flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-accent',
                            month_grid: 'mt-2 border-collapse',
                            weekday:
                                'size-9 text-xs font-medium text-muted-foreground capitalize',
                            day: 'p-0 text-center text-sm',
                            day_button:
                                'size-9 cursor-pointer rounded-full hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                            today: 'font-bold text-primary',
                            selected:
                                '[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary',
                            outside: 'text-muted-foreground/50',
                        }}
                    />
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
