// Una nota es texto plano con marcas: "## " título, "### " subtítulo, "- " lista y **negrita**.
// Así el servidor y las notas antiguas siguen igual, y no se guarda ni se pinta HTML.

export type NoteNode = {
    type: string;
    attrs?: { level?: number };
    marks?: { type: string }[];
    text?: string;
    content?: NoteNode[];
};

const HEADING = /^(#{2,3})(?: |$)/;
const ITEM = /^-(?: |$)/;

function inline(text: string): NoteNode[] {
    return text
        .split(/\*\*(.+?)\*\*/)
        .map((part, i) => ({
            type: 'text',
            text: part,
            ...(i % 2 && { marks: [{ type: 'bold' }] }),
        }))
        .filter((node) => node.text);
}

const block = (
    type: string,
    text: string,
    attrs?: NoteNode['attrs'],
): NoteNode => ({ type, ...(attrs && { attrs }), content: inline(text) });

export function parseNote(body: string): NoteNode[] {
    const nodes: NoteNode[] = [];

    for (const line of body.split(/\r\n|\r|\n/)) {
        const heading = line.match(HEADING);

        if (ITEM.test(line)) {
            const item = {
                type: 'listItem',
                content: [block('paragraph', line.replace(ITEM, ''))],
            };
            const last = nodes.at(-1);

            if (last?.type === 'bulletList') {
                last.content!.push(item);
            } else {
                nodes.push({ type: 'bulletList', content: [item] });
            }
        } else if (heading) {
            nodes.push(
                block('heading', line.replace(HEADING, ''), {
                    level: heading[1].length,
                }),
            );
        } else {
            nodes.push(block('paragraph', line));
        }
    }

    return nodes;
}

function writeInline(nodes: NoteNode[] = []): string {
    let out = '';
    let bold = false;

    // Los tramos seguidos en negrita comparten un solo par de marcas.
    for (const node of nodes) {
        const next = node.marks?.some((m) => m.type === 'bold') ?? false;

        if (next !== bold) {
            out += '**';
            bold = next;
        }

        out += node.type === 'hardBreak' ? '\n' : (node.text ?? '');
    }

    return bold ? `${out}**` : out;
}

function writeBlock(node: NoteNode): string[] {
    if (node.type === 'bulletList') {
        // shortcut: las sublistas quedan en un solo nivel; anidar si se piden.
        return (node.content ?? []).flatMap((item) =>
            (item.content ?? [])
                .flatMap(writeBlock)
                .map((line) => (ITEM.test(line) ? line : `- ${line}`)),
        );
    }

    const marks =
        node.type === 'heading' ? `${'#'.repeat(node.attrs?.level ?? 2)} ` : '';

    return [marks + writeInline(node.content)];
}

export const writeNote = (nodes: NoteNode[] = []) =>
    nodes.flatMap(writeBlock).join('\n').replace(/\n+$/, '');

/** Sin marcas, para vistas previas de una línea. */
export const plainNote = (body: string) =>
    body.replace(/^(#{2,3}|-) /gm, '').replace(/\*\*(.+?)\*\*/g, '$1');
