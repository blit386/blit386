import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { rehypePackPopups } from '../scripts/twoslash-popup-tree.mjs';
import { PopupTree } from './components/twoslash-popup';

type Node = Parameters<ReturnType<typeof rehypePackPopups>>[0];

const text = (value: string): Node => ({ type: 'text', value });
const element = (tagName: string, properties: Record<string, unknown>, ...children: Node[]): Node => ({
    type: 'element',
    tagName,
    properties,
    children,
});
const popupOf = (...children: Node[]) => element('PopupContent', { class: 'nd-copy-ignore' }, ...children);

/** Runs the plugin on a page holding `popups` and reads back the trees it declared and the index each popup refers to. */
function pack(...popups: Node[]) {
    const root: Node = { type: 'root', children: [element('span', {}, ...popups)] };
    rehypePackPopups()(root);

    // The generated code is a fixed shape, so the values are read straight from its syntax tree.
    // biome-ignore lint/suspicious/noExplicitAny: estree and MDX nodes, only reached into here.
    const [declaration] = (root.children as any)[0].data.estree.body[0].declarations;

    return {
        // biome-ignore lint/suspicious/noExplicitAny: see above.
        trees: declaration.init.elements.map((tree: any) => tree.properties[0].value.value as string) as string[],
        // biome-ignore lint/suspicious/noExplicitAny: see above.
        indexes: popups.map((popup: any) => {
            expect(popup).toMatchObject({ type: 'mdxJsxTextElement', name: 'PopupContent', children: [] });
            expect(popup.attributes[0]).toMatchObject({ name: 'className', value: 'nd-copy-ignore' });

            return popup.attributes[1].value.data.estree.body[0].expression.property.value as number;
        }),
    };
}

/** Packs `children` as a popup's content and renders them the way an open popup does. */
function roundTrip(...children: Node[]): string {
    const { trees, indexes } = pack(popupOf(...children));

    return renderToStaticMarkup(createElement(PopupTree, { tree: { json: trees[indexes[0] ?? -1] ?? '' } }));
}

describe('packed Twoslash popups (#1312)', () => {
    it('keeps token colors, classes, whitespace and special characters', () => {
        const html = roundTrip(
            element(
                'code',
                { class: 'twoslash-popup-code' },
                element('span', { style: '--shiki-light:#b31d28;--shiki-dark:#F97583' }, text('const')),
                element('span', { style: '--shiki-light:#005CC5;--shiki-dark:#79B8FF' }, text(' a: "<b>" &\n')),
            ),
            element('div', { className: ['prose', 'twoslash-popup-docs'] }, element('p', {}, text('#1 $x'))),
        );

        expect(html).toBe(
            '<code class="twoslash-popup-code"><span style="--shiki-light:#b31d28;--shiki-dark:#F97583">const</span>' +
                '<span style="--shiki-light:#005CC5;--shiki-dark:#79B8FF"> a: &quot;&lt;b&gt;&quot; &amp;\n</span></code>' +
                '<div class="prose twoslash-popup-docs"><p>#1 $x</p></div>',
        );
    });

    it('keeps every style of a span that has more than the two colors', () => {
        const style = '--shiki-light:#fff;--shiki-dark:#000;font-style:italic';

        expect(roundTrip(element('span', { style }, text('x')))).toBe(
            '<span style="--shiki-light:#fff;--shiki-dark:#000;font-style:italic">x</span>',
        );
    });

    it('stores popups with the same content once', () => {
        const a = () => popupOf(element('p', {}, text('a')));
        const b = popupOf(element('p', {}, text('b')));
        const { trees, indexes } = pack(a(), b, a());

        expect(trees).toHaveLength(2);
        expect(indexes).toEqual([0, 1, 0]);
    });

    it('drops comments and leaves a page without popups alone', () => {
        expect(roundTrip({ type: 'comment', value: 'no' }, element('p', {}, text('yes')))).toBe('<p>yes</p>');

        const root = { type: 'root', children: [element('p', {}, text('page text'))] };
        rehypePackPopups()(root);
        expect(root).toEqual({ type: 'root', children: [element('p', {}, text('page text'))] });
    });

    it('stops on a node it cannot pack', () => {
        expect(() => pack(popupOf({ type: 'mdxJsxTextElement' }))).toThrow('"mdxJsxTextElement"');
    });

    it('renders links and code blocks with the page components', () => {
        const html = roundTrip(
            element('a', { href: 'https://example.com' }, text('MDN')),
            element('pre', { class: 'shiki', tabindex: '0' }, element('code', {}, text('BT.clear(0);'))),
        );

        expect(html).toContain('<a href="https://example.com" rel="noreferrer noopener" target="_blank">MDN</a>');
        expect(html).toMatch(/<figure[^>]*class="[^"]*\bshiki\b/);
        expect(html).toContain('<button');
        expect(html).toContain('<code>BT.clear(0);</code>');
    });
});
