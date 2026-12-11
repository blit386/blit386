// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeStartClient } from './components/home-start-client';
import { PromptBoxClient } from './components/prompt-box-client';
import type { HomeExample } from './data/home-examples';

const example = (slug: string): HomeExample => ({
    slug,
    name: slug,
    idea: 'an idea',
    app: 'App',
    plan: 'free plan',
    model: 'Model',
    date: '2026-12-01',
    promptBlob: '0'.repeat(40),
    promptCommit: '0'.repeat(40),
    fill: '#000000',
    earlierPrompt: false,
    caption: 'a caption',
});

const EXAMPLES = [example('first'), example('second')];
const ORIGIN = 'https://demos.example';

const idle = vi.fn<(callback: () => void) => number>();
const cancelIdle = vi.fn();
const originalIdle = window.requestIdleCallback;
const originalCancelIdle = window.cancelIdleCallback;

let readyState: DocumentReadyState;
let unmount = () => {};

const game = () => document.querySelector('iframe');
const gameSrc = () => game()?.getAttribute('src') ?? null;
const ring = () => document.querySelector('svg');
const paused = () => document.querySelector('[data-paused]') !== null;

const render = async () => {
    const root = createRoot(document.body.appendChild(document.createElement('div')));

    // The props type requires `children`, so it goes in the props object rather than createElement's third argument.
    // biome-ignore lint/correctness/noChildrenProp: see above
    const band = createElement(HomeStartClient, { examples: EXAMPLES, origin: ORIGIN, children: null });

    await act(async () => root.render(band));
    unmount = () => act(() => root.unmount());
};

/** Runs the idle callback the component queued. */
const runIdle = () => act(() => idle.mock.calls.at(-1)?.[0]());

describe('HomeStartClient game start', () => {
    beforeEach(() => {
        Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
        idle.mockReset().mockReturnValue(7);
        cancelIdle.mockReset();
        Object.assign(window, { requestIdleCallback: idle, cancelIdleCallback: cancelIdle });
        readyState = 'loading';
        vi.spyOn(document, 'readyState', 'get').mockImplementation(() => readyState);
        document.body.innerHTML = '';
        unmount = () => {};
    });

    afterEach(() => {
        unmount();
        Object.assign(window, { requestIdleCallback: originalIdle, cancelIdleCallback: originalCancelIdle });
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('renders the band with no game and a paused ring until load and idle', async () => {
        await render();

        expect(game()).toBeNull();
        expect(ring()).not.toBeNull();
        expect(paused()).toBe(true);
        expect(idle).not.toHaveBeenCalled();

        await act(async () => window.dispatchEvent(new Event('load')));
        expect(idle).toHaveBeenCalledWith(expect.any(Function), { timeout: 2000 });
        expect(game()).toBeNull();

        runIdle();
        expect(gameSrc()).toContain('/examples/first');
        expect(paused()).toBe(false);
    });

    it('loads the game with the splash and overlay switched off', async () => {
        readyState = 'complete';
        await render();

        runIdle();
        expect(gameSrc()).toBe('http://localhost:5173/examples/first.html?nosplash&nooverlay');
    });

    it('loads the deployed game from the demos origin with the same flags', async () => {
        vi.stubEnv('DEV', false);

        try {
            readyState = 'complete';
            await render();

            runIdle();
            expect(gameSrc()).toBe(`${ORIGIN}/examples/first?nosplash&nooverlay`);
        } finally {
            vi.unstubAllEnvs();
        }
    });

    it('waits only for idle when the page had already loaded at hydration', async () => {
        readyState = 'complete';
        await render();

        expect(idle).toHaveBeenCalledOnce();
        runIdle();
        expect(gameSrc()).toContain('/examples/first');
    });

    it('stops waiting for load after five seconds', async () => {
        vi.useFakeTimers();
        await render();

        act(() => vi.advanceTimersByTime(4999));
        expect(idle).not.toHaveBeenCalled();

        act(() => vi.advanceTimersByTime(1));
        expect(idle).toHaveBeenCalledOnce();

        window.dispatchEvent(new Event('load'));
        expect(idle).toHaveBeenCalledOnce();
    });

    it('drops the load deadline on unmount', async () => {
        vi.useFakeTimers();
        await render();
        unmount();
        unmount = () => {};

        vi.runAllTimers();
        expect(idle).not.toHaveBeenCalled();
    });

    it('falls back to a timeout where requestIdleCallback is missing', async () => {
        vi.useFakeTimers();
        Object.assign(window, { requestIdleCallback: undefined });
        readyState = 'complete';
        await render();

        expect(game()).toBeNull();
        act(() => vi.runAllTimers());
        expect(gameSrc()).toContain('/examples/first');
    });

    it('starts the example picked before the start, not the first one', async () => {
        readyState = 'complete';
        await render();

        act(() => document.querySelector<HTMLButtonElement>('[aria-label="Next example"]')?.click());
        expect(game()).toBeNull();

        runIdle();
        expect(gameSrc()).toContain('/examples/second');
        expect(document.querySelectorAll('iframe')).toHaveLength(1);
    });

    it('cancels the pending start on unmount', async () => {
        await render();
        unmount();
        unmount = () => {};

        window.dispatchEvent(new Event('load'));
        expect(idle).not.toHaveBeenCalled();
    });

    it('cancels a queued idle callback on unmount', async () => {
        readyState = 'complete';
        await render();
        unmount();
        unmount = () => {};

        expect(cancelIdle).toHaveBeenCalledWith(7);
    });
});

describe('HomeStartClient phone layout', () => {
    beforeEach(() => {
        Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
        document.body.innerHTML = '';
    });

    afterEach(() => {
        unmount();
        unmount = () => {};
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    const renderWithPrompt = async () => {
        const root = createRoot(document.body.appendChild(document.createElement('div')));
        const band = createElement(HomeStartClient, {
            examples: EXAMPLES,
            origin: ORIGIN,
            // biome-ignore lint/correctness/noChildrenProp: the props type requires `children`, as in `render` above
            children: createElement(PromptBoxClient),
        });

        await act(async () => root.render(band));
        unmount = () => act(() => root.unmount());
    };

    const button = (label: string) =>
        [...document.querySelectorAll('button')].find((entry) => entry.textContent?.includes(label));

    it('counts the examples in place of the dots', async () => {
        await renderWithPrompt();

        expect(document.body.textContent).toContain('1 / 2');
        act(() => document.querySelector<HTMLButtonElement>('[aria-label="Next example"]')?.click());
        expect(document.body.textContent).toContain('2 / 2');
    });

    it('unfolds the prompt box when the copy fails, so the Ctrl+C fallback is visible', async () => {
        vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
        await renderWithPrompt();

        expect(document.querySelector('[data-folded]')).not.toBeNull();

        await act(async () => button('Copy the prompt')?.click());

        expect(document.querySelector('[data-folded]')).toBeNull();
        expect(document.querySelector('textarea[aria-label="The prompt"]')).not.toBeNull();
        expect(button('Hide the prompt')?.getAttribute('aria-expanded')).toBe('true');
    });
});
