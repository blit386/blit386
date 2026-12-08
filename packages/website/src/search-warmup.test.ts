// @vitest-environment happy-dom
import { flexsearchStaticClient } from 'fumadocs-core/search/client/flexsearch-static';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchWarmup } from './components/search-warmup';

vi.mock('fumadocs-core/search/client/flexsearch-static', () => ({ flexsearchStaticClient: vi.fn() }));

describe('SearchWarmup', () => {
    let unmount: () => void;

    beforeEach(async () => {
        vi.mocked(flexsearchStaticClient).mockClear();
        Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
        document.body.innerHTML = '<button data-search><svg id="icon"></svg></button><button id="other"></button>';

        const root = createRoot(document.body.appendChild(document.createElement('div')));

        await act(async () => root.render(createElement(SearchWarmup)));
        unmount = () => act(() => root.unmount());
    });

    afterEach(() => unmount());

    it('fetches nothing until a search button is pointed at', () => {
        expect(flexsearchStaticClient).not.toHaveBeenCalled();
    });

    it('starts the index download for the URL the default dialog uses', () => {
        document.getElementById('icon')?.dispatchEvent(new Event('pointerover', { bubbles: true }));

        expect(flexsearchStaticClient).toHaveBeenCalledWith({ from: '/api/search' });
    });

    it('ignores other elements', () => {
        document.getElementById('other')?.dispatchEvent(new Event('focusin', { bubbles: true }));

        expect(flexsearchStaticClient).not.toHaveBeenCalled();
    });
});
