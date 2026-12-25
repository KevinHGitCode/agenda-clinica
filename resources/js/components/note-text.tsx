import { parseNote } from '@/lib/note-format';
import type { NoteNode } from '@/lib/note-format';
import { cn } from '@/lib/utils';

/** Estilos que comparten el editor y la lectura. */
export const NOTE_STYLES =
    '[&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-bold break-words whitespace-pre-wrap';

function render(node: NoteNode, key: number) {
    if (node.type === 'text') {
        return node.marks ? <strong key={key}>{node.text}</strong> : node.text;
    }

    const Tag = (
        {
            paragraph: 'p',
            bulletList: 'ul',
            listItem: 'li',
            heading: node.attrs?.level === 3 ? 'h3' : 'h2',
        } as const
    )[node.type as 'paragraph' | 'bulletList' | 'listItem' | 'heading'];

    return (
        <Tag key={key}>
            {node.content?.length ? node.content.map(render) : <br />}
        </Tag>
    );
}

export function NoteText({
    body,
    className,
}: {
    body: string;
    className?: string;
}) {
    return (
        <div className={cn(NOTE_STYLES, className)}>
            {parseNote(body).map(render)}
        </div>
    );
}
