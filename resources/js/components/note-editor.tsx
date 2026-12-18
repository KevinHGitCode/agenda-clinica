import { Extension } from '@tiptap/core';
import { Slice } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Heading2, Heading3, List, Pilcrow } from 'lucide-react';
import { NOTE_STYLES } from '@/components/note-text';
import { Button } from '@/components/ui/button';
import { parseNote, writeNote } from '@/lib/note-format';
import type { NoteNode } from '@/lib/note-format';
import { cn } from '@/lib/utils';

/** Pinta de rojo lo que coincida: son caracteres que no se pueden guardar. */
const highlight = (pattern: RegExp) =>
    Extension.create({
        name: 'unsupported',
        addProseMirrorPlugins: () => [
            new Plugin({
                props: {
                    decorations: ({ doc }) => {
                        const marks: Decoration[] = [];

                        doc.descendants((node, pos) => {
                            for (const m of node.text?.matchAll(pattern) ??
                                []) {
                                marks.push(
                                    Decoration.inline(
                                        pos + m.index,
                                        pos + m.index + m[0].length,
                                        {
                                            class: 'bg-red-500 shadow-[0_0_0_3px_var(--color-red-500)]',
                                        },
                                    ),
                                );
                            }
                        });

                        return DecorationSet.create(doc, marks);
                    },
                },
            }),
        ],
    });

/** Recibe el texto solo al montarse; para reemplazarlo, cambia su key. */
export function NoteEditor({
    value,
    onChange,
    unsupported,
    invalid,
}: {
    value: string;
    onChange: (value: string) => void;
    unsupported: RegExp;
    invalid: boolean;
}) {
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: { levels: [2, 3] },
                blockquote: false,
                code: false,
                codeBlock: false,
                horizontalRule: false,
                italic: false,
                link: false,
                orderedList: false,
                strike: false,
                underline: false,
                trailingNode: false,
            }),
            highlight(unsupported),
        ],
        content: { type: 'doc', content: parseNote(value) },
        autofocus: 'end',
        editorProps: {
            attributes: {
                role: 'textbox',
                'aria-label': 'Nota de hoy',
                'aria-multiline': 'true',
                class: cn(
                    NOTE_STYLES,
                    'min-h-full p-3 text-base leading-relaxed outline-none',
                ),
            },
            // Lo pegado como texto conserva sus líneas y sus marcas.
            clipboardTextParser: (text, _context, _plain, view) =>
                Slice.maxOpen(
                    view.state.schema.nodeFromJSON({
                        type: 'doc',
                        content: parseNote(text),
                    }).content,
                ),
        },
        onUpdate: ({ editor }) =>
            onChange(writeNote((editor.getJSON() as NoteNode).content)),
    });

    // El compilador de React memoiza por referencia: sin esto los botones no se actualizan.
    const active = useEditorState({
        editor,
        selector: ({ editor }) => ({
            title: editor?.isActive('heading', { level: 2 }),
            subtitle: editor?.isActive('heading', { level: 3 }),
            text: editor?.isActive('paragraph'),
            bold: editor?.isActive('bold'),
            list: editor?.isActive('bulletList'),
        }),
    });

    if (!editor || !active) {
        return null;
    }

    const chain = () => editor.chain().focus();
    const tools = [
        {
            label: 'Título',
            icon: Heading2,
            active: active.title,
            run: () => chain().toggleHeading({ level: 2 }).run(),
        },
        {
            label: 'Subtítulo',
            icon: Heading3,
            active: active.subtitle,
            run: () => chain().toggleHeading({ level: 3 }).run(),
        },
        {
            label: 'Texto normal',
            icon: Pilcrow,
            active: active.text,
            run: () => chain().setParagraph().run(),
        },
        {
            label: 'Negrita (Ctrl+B)',
            icon: Bold,
            active: active.bold,
            run: () => chain().toggleBold().run(),
        },
        {
            label: 'Lista',
            icon: List,
            active: active.list,
            run: () => chain().toggleBulletList().run(),
        },
    ];

    return (
        <div
            data-invalid={invalid}
            className="flex min-h-0 flex-1 flex-col rounded-md border border-input focus-within:ring-[3px] focus-within:ring-ring/50 data-[invalid=true]:border-destructive"
        >
            <div
                role="toolbar"
                aria-label="Formato"
                className="flex gap-1 border-b p-1"
            >
                {tools.map(({ label, icon: Icon, active, run }) => (
                    <Button
                        key={label}
                        type="button"
                        size="icon"
                        variant={active ? 'secondary' : 'ghost'}
                        aria-label={label}
                        title={label}
                        aria-pressed={active}
                        onClick={run}
                    >
                        <Icon />
                    </Button>
                ))}
            </div>
            <EditorContent
                editor={editor}
                className="min-h-0 flex-1 overflow-y-auto [&>div]:min-h-full"
            />
        </div>
    );
}
