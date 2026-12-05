// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { folderScope, HOLDS_CURRENT, handleMenuClick, isWithin, updateMarks } from './folder-scope';

describe('folderScope', () => {
    it('is the folder page when it has one', () => {
        expect(folderScope('/docs/build-a-game', '/docs/build-a-game/agents')).toBe('/docs/build-a-game');
    });

    it('keeps a folder with no page marked across its siblings only', () => {
        const scope = folderScope(null, '/docs/build-a-game/kit-guides/audio/');

        expect(isWithin('/docs/build-a-game/kit-guides/basics', scope)).toBe(true);
        expect(isWithin('/docs/build-a-game/kit-guides-old', scope)).toBe(false);
        expect(isWithin('/docs/faq', scope)).toBe(false);
    });
});

/** The Blog folder as fumadocs-ui draws it; `current` is the URL of the active link, if any is in the menu. */
function menu({ current = '', state = 'open', sidebar = 'nd-sidebar' } = {}) {
    const link = (href: string, inner = '') => `<a href="${href}" data-active="${href === current}">${inner}</a>`;
    const posts = state === 'open' ? link('/blog/post') : '';

    document.body.innerHTML = `<div id="${sidebar}"><div data-state="${state}">${link('/blog', '<svg data-icon></svg>')}<div data-state="${state}" id="blog">${posts}</div></div></div>`;

    const header = document.querySelector('a[href="/blog"]') as Element;

    return {
        chevron: header.querySelector('[data-icon]') as Element,
        mark: () => header.parentElement?.getAttribute(HOLDS_CURRENT),
    };
}

describe('the left menu', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('opens the folder page when its chevron collapses the page being read', () => {
        const { chevron, mark } = menu({ current: '/blog/post' });

        expect(handleMenuClick(chevron, '/blog/post')).toBe('/blog');
        expect(mark()).toBe('/blog');
    });

    it('only collapses in the narrow-screen drawer', () => {
        const { chevron, mark } = menu({ current: '/blog/post', sidebar: 'nd-sidebar-mobile' });

        expect(handleMenuClick(chevron, '/blog/post')).toBeUndefined();
        expect(mark()).toBe('/blog');
    });

    it('stays on a page that is under the folder URL but not in the folder', () => {
        const { chevron } = menu();

        expect(handleMenuClick(chevron, '/blog/tags')).toBeUndefined();
    });

    it('marks a closed folder when navigation lands inside it, and clears the mark on leaving', () => {
        const { mark } = menu({ state: 'closed' });

        updateMarks(document, '/blog/post');
        expect(mark()).toBe('/blog');

        updateMarks(document, '/docs');
        expect(mark()).toBeNull();
    });

    it('leaves an open folder unmarked', () => {
        const { mark } = menu();

        updateMarks(document, '/blog/tags');
        expect(mark()).toBeNull();
    });
});
