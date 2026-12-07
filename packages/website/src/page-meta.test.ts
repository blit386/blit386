import { Children, createElement, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, expect, test } from 'vitest';
import { createFakePage, createMockAppContext } from './__test__/press-context';
import { renderPageMeta, replaceDocsHeading, replaceFrameworkPageMeta } from './page-meta';

/** The shape fumapress 0.7.3's internal `renderPageMeta` returns: a Fragment led by `<title>`. */
const frameworkMeta = (title: string) =>
    createElement(
        Fragment,
        null,
        createElement('title', null, title),
        createElement('meta', { property: 'og:title', content: title }),
    );

const elements = (node: ReactNode): ReactElement<{ children?: ReactNode; content?: string }>[] =>
    Children.toArray(node).filter(isValidElement) as ReactElement<{ children?: ReactNode; content?: string }>[];

describe('renderPageMeta', () => {
    test('puts the pageTitle rule into <title> and og:title', () => {
        const page = createFakePage({ url: '/docs/api/audio', title: 'Audio' });
        const [title, ogTitle] = elements(renderPageMeta(page, createMockAppContext()).props.children);

        expect(title?.type).toBe('title');
        expect(title?.props.children).toBe('BLIT386 - Audio API reference');
        expect(ogTitle?.props.content).toBe('BLIT386 - Audio API reference');
    });

    test('throws for a page with no title', () => {
        const page = createFakePage({ url: '/blog/untitled' });

        expect(() => renderPageMeta(page, createMockAppContext())).toThrow(/no title/);
    });
});

describe('replaceFrameworkPageMeta', () => {
    const ours = createElement('title', null, 'ours');

    test("swaps fumapress's meta for ours and keeps the page", () => {
        const page = createElement('article', null, 'body');
        const [first, second, ...extra] = elements(replaceFrameworkPageMeta(ours)([frameworkMeta('Audio'), page]));

        expect(first?.props.children).toBe(ours);
        expect(second?.type).toBe('article');
        expect(extra).toEqual([]);
    });

    test('throws when the first child is not the framework meta', () => {
        const transform = replaceFrameworkPageMeta(ours);

        expect(() => transform([createElement('article', null, 'body'), frameworkMeta('Audio')])).toThrow(/BT-893/);
        expect(() => transform(createElement(Fragment, null, createElement('meta')))).toThrow(/BT-893/);
    });
});

describe('replaceDocsHeading', () => {
    const heading = (title: string) => createElement('h1', null, title);

    test('puts the section suffix into the heading and keeps the rest', () => {
        const [first, second, ...extra] = elements(
            replaceDocsHeading('Audio', 'Audio API reference')([heading('Audio'), createElement('p', null, 'desc')]),
        );

        expect(first?.type).toBe('h1');
        expect(first?.props.children).toBe('Audio API reference');
        expect(second?.type).toBe('p');
        expect(extra).toEqual([]);
    });

    test('throws when the first child is not the heading for this title', () => {
        expect(() => replaceDocsHeading('Audio', 'Audio API reference')([heading('Input')])).toThrow(/BT-893/);
        expect(() => replaceDocsHeading('Audio', 'Audio API reference')([createElement('p', null, 'x')])).toThrow(
            /BT-893/,
        );
    });
});
