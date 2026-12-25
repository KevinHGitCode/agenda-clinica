import { expect, test } from 'vite-plus/test';
import { parseNote, plainNote, writeNote } from './note-format';

const round = (body: string) => writeNote(parseNote(body));

test('lo escrito vuelve igual', () => {
    for (const body of [
        '',
        'Una nota antigua\nen dos líneas.\n\nY otra.',
        '## Motivo\n### Detalle\n- **dolor** leve\n- sin fiebre\n\nPA<120> y <b>no es HTML</b> * 2 # 3',
        'a ** suelto y #sin espacio -5 grados',
    ]) {
        expect(round(body)).toBe(body);
    }
});

test('interpreta las marcas', () => {
    expect(parseNote('## T')[0]).toMatchObject({
        type: 'heading',
        attrs: { level: 2 },
    });
    expect(parseNote('- a\n- b')[0].content).toHaveLength(2);
    expect(plainNote('## T\n- **x** y')).toBe('T\nx y');
});
