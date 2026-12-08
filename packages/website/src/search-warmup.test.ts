// @vitest-environment happy-dom
import { flexsearchStaticClient } from 'fumadocs-core/search/client/flexsearch-static';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchWarmup } from './components/search-warmup';

vi.mock('fumadocs-core/search/client/flexsearch-static', () => ({ flexsearchStaticClient: vi.fn() }));

const search = vi.fn();

describe('SearchWarmup', () => {
    let unmount: () => void;

    beforeEach(async () => {
        vi.mocked(flexsearchStaticClient).mockReset();
        search.mockReset().mockResolvedValue([]);
        vi.mocked(flexsearchStaticClient).mockReturnValue({ deps: [], search });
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

    it('starts the index download for the URL the default dialog uses', async () => {
        document.getElementById('icon')?.dispatchEvent(new Event('pointerover', { bubbles: true }));

        await vi.waitFor(() => expect(flexsearchStaticClient).toHaveBeenCalledWith({ from: '/api/search' }));
    });

    it('also starts it on focus of the full-width search button', async () => {
        document.body.insertAdjacentHTML('beforeend', '<button id="full" data-search-full></button>');
        document.getElementById('full')?.dispatchEvent(new Event('focusin', { bubbles: true }));
        await vi.waitFor(() => expect(flexsearchStaticClient).toHaveBeenCalledTimes(1));
    });

    it('starts it on a mouse pointer event but not a touch one', async () => {
        const icon = document.getElementById('icon');
        icon?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'touch' }));
        await new Promise((resolve) => setTimeout(resolve, 20));

        expect(flexsearchStaticClient).not.toHaveBeenCalled();

        icon?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
        await vi.waitFor(() => expect(flexsearchStaticClient).toHaveBeenCalledTimes(1));
    });

    it('stops listening after unmount', async () => {
        unmount();
        document.getElementById('icon')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
        await new Promise((resolve) => setTimeout(resolve, 20));

        expect(flexsearchStaticClient).not.toHaveBeenCalled();
    });

    it('logs a failed download instead of leaving an unhandled rejection', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        search.mockRejectedValue(new Error('failed to fetch exported search indexes'));
        document.getElementById('icon')?.dispatchEvent(new Event('pointerover', { bubbles: true }));
        await vi.waitFor(() => expect(warn).toHaveBeenCalledWith('Search index warm-up failed', expect.any(Error)));

        warn.mockRestore();
    });

    it('ignores other elements', async () => {
        document.getElementById('other')?.dispatchEvent(new Event('focusin', { bubbles: true }));
        await new Promise((resolve) => setTimeout(resolve, 20));

        expect(flexsearchStaticClient).not.toHaveBeenCalled();
    });
});
