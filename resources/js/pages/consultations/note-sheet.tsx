import { Link, router, useForm } from '@inertiajs/react';
import { CheckCheck, FilePen, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ConsultationController from '@/actions/App/Http/Controllers/ConsultationController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { draft as saveDraft } from '@/routes/consultations';

// Los mismos que rechaza el servidor: ClinicalNote::UNSUPPORTED.
const UNSUPPORTED =
    /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\u200B\u200C\u200E\u200F\u2028-\u202E\u2060-\u2064\u2066-\u2069\uE000-\uF8FF\uFEFF\uFFF9-\uFFFB\uFFFD\u{F0000}-\u{10FFFF}\p{Cs}]/gu;
const LIMIT = 5000;
const EDITOR =
    'w-full rounded-md border p-3 font-sans text-base leading-relaxed whitespace-pre-wrap break-words [scrollbar-gutter:stable]';

export type Draft = { body: string; saved_at: string | null };

/** Lo que aún no llegó al servidor, con la versión sobre la que se escribió. */
function unsent(key: string, draft: Draft): string | null {
    try {
        const local = JSON.parse(localStorage.getItem(key) ?? 'null');

        // Si desde entonces se guardó algo en otro equipo, manda el servidor.
        return local?.base === draft.saved_at ? local.body : null;
    } catch {
        return null;
    }
}

/** Los botones de la atención: salir (avisa si hay nota empezada) y escribir. */
export function NoteSheet({
    id,
    draft,
    backHref,
}: {
    id: number;
    draft: Draft;
    backHref: string;
}) {
    const [leaving, setLeaving] = useState(false);
    const key = `nota-borrador-${id}`;
    const [body, setBody] = useState(() => unsent(key, draft) ?? draft.body);
    const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>(
        draft.body ? 'saved' : 'idle',
    );
    const [retry, setRetry] = useState(0);
    const sent = useRef(draft.body);
    const version = useRef(draft.saved_at);
    const latest = useRef(body);
    const queue = useRef(Promise.resolve());
    const mirror = useRef<HTMLDivElement>(null);
    const form = useForm({ body: '' });

    const change = (value: string) => {
        setBody(value);
        latest.current = value;
        localStorage.setItem(
            key,
            JSON.stringify({ body: value, base: version.current }),
        );
    };

    const send = async (text: string) => {
        setState('saving');

        try {
            const token = document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1];
            const response = await fetch(saveDraft.url(id), {
                method: 'PUT',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(token ?? ''),
                },
                // Un par roto haría ilegible la petición completa.
                body: JSON.stringify({
                    body: text.replace(/\p{Cs}/gu, '\uFFFD'),
                }),
            });

            if (!response.ok) {
                throw new Error(response.statusText);
            }

            const { saved_at } = await response.json();
            sent.current = text;
            version.current = saved_at;

            if (latest.current === text) {
                localStorage.removeItem(key);
                setState('saved');
            } else {
                localStorage.setItem(
                    key,
                    JSON.stringify({ body: latest.current, base: saved_at }),
                );
            }

            // Para que "atrás" en el navegador no muestre una versión vieja.
            router.replaceProp('draft', { body: text, saved_at });
        } catch {
            setState('error');
        }
    };

    // Guarda medio segundo después de dejar de escribir, una petición a la vez.
    useEffect(() => {
        if (body === sent.current) {
            return;
        }

        const timer = setTimeout(() => {
            queue.current = queue.current.then(() => send(body));
        }, 500);

        return () => clearTimeout(timer);
    }, [body, retry]);

    useEffect(() => {
        const again = () => setRetry((n) => n + 1);
        window.addEventListener('online', again);

        return () => window.removeEventListener('online', again);
    }, []);

    const parts = body.split(new RegExp(`(${UNSUPPORTED.source})`, 'u'));
    const bad = parts.flatMap((part, i) =>
        i % 2
            ? [
                  {
                      code: `U+${part.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`,
                      line: parts.slice(0, i).join('').split('\n').length,
                  },
              ]
            : [],
    );

    return (
        <>
            {body ? (
                <Button variant="outline" onClick={() => setLeaving(true)}>
                    Cancelar
                </Button>
            ) : (
                <Button asChild variant="outline">
                    <Link href={backHref}>Cancelar</Link>
                </Button>
            )}
            <Dialog open={leaving} onOpenChange={setLeaving}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tienes una nota en proceso</DialogTitle>
                        <DialogDescription>
                            ¿Seguro que quieres salir? No se perderá: podrás
                            continuarla después.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setLeaving(false)}
                        >
                            Seguir aquí
                        </Button>
                        <Button asChild>
                            <Link href={backHref}>Salir</Link>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Sheet>
                <SheetTrigger asChild>
                    <Button>
                        {body ? <FilePen /> : <Plus />}
                        {body ? 'Continuar nota' : 'Nueva nota'}
                    </Button>
                </SheetTrigger>
                <SheetContent
                    aria-describedby={undefined}
                    className="w-full gap-0 sm:max-w-3xl"
                >
                    <SheetHeader>
                        <SheetTitle>Nota de la consulta</SheetTitle>
                    </SheetHeader>
                    <form
                        className="flex min-h-0 flex-1 flex-col gap-3 p-4 pt-0"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.transform(() => ({ body }));
                            form.post(ConsultationController.finish.url(id), {
                                onSuccess: () => localStorage.removeItem(key),
                            });
                        }}
                    >
                        <div className="relative min-h-0 flex-1">
                            {/* Copia invisible detrás del texto: solo pinta las marcas. */}
                            <div
                                ref={mirror}
                                aria-hidden="true"
                                className={`${EDITOR} absolute inset-0 overflow-hidden border-transparent text-transparent`}
                            >
                                {parts.map((part, i) =>
                                    i % 2 ? (
                                        <mark
                                            key={i}
                                            className="bg-red-500 text-transparent shadow-[0_0_0_3px_var(--color-red-500)]"
                                        >
                                            {part}
                                        </mark>
                                    ) : (
                                        part
                                    ),
                                )}{' '}
                            </div>
                            <textarea
                                aria-label="Nota de hoy"
                                aria-invalid={bad.length > 0}
                                autoFocus
                                value={body}
                                onChange={(e) => change(e.target.value)}
                                onScroll={(e) => {
                                    mirror.current!.scrollTop =
                                        e.currentTarget.scrollTop;
                                }}
                                className={`${EDITOR} relative size-full resize-none border-input bg-transparent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none`}
                            />
                        </div>

                        {bad.length > 0 && (
                            <div
                                role="alert"
                                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                            >
                                <span>
                                    No se puede guardar: hay {bad.length}{' '}
                                    {bad.length === 1
                                        ? 'carácter marcado'
                                        : 'caracteres marcados'}{' '}
                                    en rojo (
                                    {bad
                                        .slice(0, 3)
                                        .map(
                                            (b) => `línea ${b.line}: ${b.code}`,
                                        )
                                        .join(', ')}
                                    {bad.length > 3 && '…'}).
                                </span>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        change(body.replace(UNSUPPORTED, ''))
                                    }
                                >
                                    Quitar marcados
                                </Button>
                            </div>
                        )}
                        <InputError message={form.errors.body} />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                                role="status"
                                className="text-sm text-muted-foreground"
                            >
                                {
                                    {
                                        idle: 'El borrador se guarda solo.',
                                        saving: 'Guardando borrador…',
                                        saved: 'Borrador guardado.',
                                        error: 'Sin conexión con el servidor: queda en este equipo.',
                                    }[state]
                                }{' '}
                                <span
                                    className={
                                        body.length > LIMIT
                                            ? 'font-semibold text-destructive'
                                            : ''
                                    }
                                >
                                    {body.length}/{LIMIT}
                                </span>
                            </p>
                            <Button
                                disabled={
                                    form.processing ||
                                    bad.length > 0 ||
                                    body.length > LIMIT
                                }
                            >
                                <CheckCheck /> Guardar y finalizar atención
                            </Button>
                        </div>
                    </form>
                </SheetContent>
            </Sheet>
        </>
    );
}
