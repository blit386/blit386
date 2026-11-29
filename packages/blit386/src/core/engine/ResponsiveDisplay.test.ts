/**
 * Tests for the responsive display mode: size picking, `configure()` validation, and the engine-level resize flow
 * (settle debounce, frame-boundary apply, `onDisplayResize`, pointer mapping) on the real engine.
 */

import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { startEngine } from '../../__test__/engineHarness';
import type { Effect } from '../../render/effects/Effect';
import { MAX_RENDER_DIMENSION } from '../../utils/RenderLimits';
import { Vector2i } from '../../utils/Vector2i';
import { BTAPI } from '../BTAPI';
import type { HardwareSettings, IBTDemo } from '../IBTDemo';
import {
    computeResponsiveSize,
    findResponsiveDisplayError,
    RESIZE_SETTLE_MS,
    ResponsiveDisplay,
} from './ResponsiveDisplay';

describe('computeResponsiveSize', () => {
    it.each([
        // parentW, parentH, settings, expected [width, height, scale, cssW, cssH]
        ['a wide band at 2x', 1280, 300, { height: 150 }, [640, 150, 2, 1280, 300]],
        ['a phone band at 2x', 375, 300, { height: 150 }, [187, 150, 2, 374, 300]],
        ['a short phone band at 1x', 375, 200, { height: 150 }, [375, 150, 1, 375, 150]],
        ['a 3x band that leaves a remainder', 1000, 480, { height: 150 }, [333, 150, 3, 999, 450]],
        ['the maxWidth cap', 1920, 300, { height: 150, maxWidth: 400 }, [400, 150, 2, 800, 300]],
        ['minWidth forcing a smaller scale', 500, 300, { height: 150, minWidth: 320 }, [500, 150, 1, 500, 150]],
    ] as const)('picks %s', (_label, parentW, parentH, settings, expected) => {
        const size = computeResponsiveSize(parentW, parentH, settings);

        expect([size.width, size.height, size.scale, size.cssWidth, size.cssHeight]).toEqual(expected);
    });

    it('shrinks the CSS size, keeping the aspect, when a 1x canvas does not fit', () => {
        const short = computeResponsiveSize(800, 100, { height: 200 });

        expect([short.width, short.height, short.scale]).toEqual([800, 200, 1]);
        expect([short.cssWidth, short.cssHeight]).toEqual([400, 100]);

        const narrow = computeResponsiveSize(160, 300, { height: 150, minWidth: 320 });

        expect([narrow.width, narrow.scale]).toEqual([320, 1]);
        expect([narrow.cssWidth, narrow.cssHeight]).toEqual([160, 75]);
    });

    it('never picks a width past the render limits', () => {
        const size = computeResponsiveSize(20_000, 4096, { height: 4096 });

        expect(size.width).toBe(4096); // 4096 * 4096 is the pixel-area cap.
        expect(computeResponsiveSize(20_000, 10, { height: 10 }).width).toBe(MAX_RENDER_DIMENSION);
    });
});

describe('findResponsiveDisplayError', () => {
    it('ignores a configure() without responsiveDisplay', () => {
        expect(findResponsiveDisplayError(undefined)).toBeNull();
        expect(findResponsiveDisplayError({ displaySize: new Vector2i(320, 240) })).toBeNull();
    });

    it('accepts valid settings', () => {
        expect(findResponsiveDisplayError({ responsiveDisplay: { height: 150, minWidth: 160, maxWidth: 640 } })).toBe(
            null,
        );
    });

    it.each(['displaySize', 'drawingBufferSize', 'maxCanvasSize'] as const)('rejects it together with %s', (field) => {
        const error = findResponsiveDisplayError({ responsiveDisplay: { height: 150 }, [field]: new Vector2i(1, 1) });

        expect(error).toContain(`combined with ${field}`);
    });

    it.each([
        ['responsiveDisplay.height', { height: 0 }],
        ['responsiveDisplay.height', { height: 1.5 }],
        ['responsiveDisplay.height', { height: MAX_RENDER_DIMENSION + 1 }],
        ['responsiveDisplay.minWidth', { height: 150, minWidth: -1 }],
        ['responsiveDisplay.maxWidth', { height: 150, maxWidth: Number.NaN }],
    ])('rejects a bad %s', (field, settings) => {
        expect(findResponsiveDisplayError({ responsiveDisplay: settings })).toContain(field);
    });

    it('rejects a fixed-size field returned as null', () => {
        const partial = { responsiveDisplay: { height: 150 }, displaySize: null };

        expect(findResponsiveDisplayError(partial as unknown as Partial<HardwareSettings>)).toContain(
            'combined with displaySize',
        );
    });

    it('rejects minWidth larger than maxWidth', () => {
        expect(
            findResponsiveDisplayError({ responsiveDisplay: { height: 150, minWidth: 400, maxWidth: 200 } }),
        ).toContain('larger than responsiveDisplay.maxWidth');
    });
});

describe('responsive display on the engine', () => {
    let dispose: (() => void) | null = null;

    afterEach(() => {
        dispose?.();
        dispose = null;
        vi.useRealTimers();
    });

    /**
     * Boots a responsive game in a parent of the given size and records every `onDisplayResize` call.
     *
     * @param width - Parent content-box width.
     * @param height - Parent content-box height.
     * @returns The harness and the recorded resize sizes.
     */
    async function boot(width: number, height: number) {
        const engine = await startEngine({
            read: () => BTAPI.instance.getHardwareSettings()?.displaySize.clone(),
            configure: { responsiveDisplay: { height: 150 } },
            parent: { width, height },
        });
        const resizes: Vector2i[] = [];

        (BTAPI.instance.demo as IBTDemo).onDisplayResize = (size) => resizes.push(size);
        dispose = engine.dispose;
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        return { engine, resizes };
    }

    it('sizes the display from the parent before init()', async () => {
        await boot(1280, 300);

        expect(BTAPI.instance.getHardwareSettings()?.displaySize).toEqual(new Vector2i(640, 150));
    });

    it('applies one resize after the parent settles, at the next frame', async () => {
        const { engine, resizes } = await boot(1280, 300);

        engine.resizeParent(1000, 300);
        vi.advanceTimersByTime(RESIZE_SETTLE_MS / 2);
        engine.resizeParent(900, 300);
        engine.frame(1000 / 60);

        expect(resizes).toEqual([]);

        vi.advanceTimersByTime(RESIZE_SETTLE_MS);

        expect(resizes).toEqual([]); // Not inside the observer or timer: at a frame boundary.

        engine.frame(1000 / 60);

        expect(resizes).toEqual([new Vector2i(450, 150)]);
        expect(engine.updates.at(-1)).toEqual(new Vector2i(450, 150));
    });

    it('does not call onDisplayResize when the logical size did not change', async () => {
        const { engine, resizes } = await boot(1280, 300);

        engine.resizeParent(1281, 300);
        vi.advanceTimersByTime(RESIZE_SETTLE_MS);
        engine.frame(1000 / 60);

        expect(resizes).toEqual([]);
    });

    it('keeps the current size while the parent measures 0 (hidden)', async () => {
        const { engine, resizes } = await boot(1280, 300);

        engine.resizeParent(0, 0);
        vi.advanceTimersByTime(RESIZE_SETTLE_MS);
        engine.frame(1000 / 60);

        expect(resizes).toEqual([]);
        expect(BTAPI.instance.getHardwareSettings()?.displaySize).toEqual(new Vector2i(640, 150));
    });

    it('maps the pointer onto the new logical pixels after a resize', async () => {
        const { engine } = await boot(1280, 300);

        engine.resizeParent(600, 300); // 2x, 300x150 logical, 600x300 CSS.
        vi.advanceTimersByTime(RESIZE_SETTLE_MS);
        engine.frame(1000 / 60);
        engine.pointer('pointermove', { clientX: 201, clientY: 101 });
        engine.frame(1000 / 60);

        expect(BTAPI.instance.pointer?.getPos(0)).toEqual(new Vector2i(100, 50));
    });

    it('keeps a stationary pointer on its logical pixel, with zero delta, across a resize', async () => {
        const { engine } = await boot(1280, 300);

        engine.pointer('pointermove', { clientX: 401, clientY: 101 }); // 2x: logical (200, 50).
        engine.frame(1000 / 60);
        engine.frame(1000 / 60);
        engine.resizeParent(1500, 450); // 3x, 500x150 logical, 1500x450 CSS.
        vi.advanceTimersByTime(RESIZE_SETTLE_MS);
        engine.frame(1000 / 60);

        expect(BTAPI.instance.pointer?.getPos(0)).toEqual(new Vector2i(133, 33));
        expect(BTAPI.instance.pointer?.getDelta(0)).toEqual(new Vector2i(0, 0));
    });

    it('sizes from the observer entry, rounded down, instead of the rounded client size', async () => {
        const { engine, resizes } = await boot(1280, 300);

        engine.resizeParent(1002, 300, { width: 1001.6, height: 300 }); // clientWidth rounds up; the box is 1001.
        vi.advanceTimersByTime(RESIZE_SETTLE_MS);
        engine.frame(1000 / 60);

        expect(resizes).toEqual([new Vector2i(500, 150)]);
    });

    it('holds a pending resize while BT.renderAt keeps the game parked', async () => {
        const { engine, resizes } = await boot(1280, 300);

        BTAPI.instance.isSeekParked = true;
        engine.resizeParent(900, 300);
        vi.advanceTimersByTime(RESIZE_SETTLE_MS);
        BTAPI.instance.responsive.applyPending();

        expect(resizes).toEqual([]);

        BTAPI.instance.isSeekParked = false;
        BTAPI.instance.responsive.applyPending();

        expect(resizes).toEqual([new Vector2i(450, 150)]);
    });

    it('tells a hot-swapped instance about a resize that landed while its init() ran', async () => {
        const { engine, resizes } = await boot(1280, 300);
        const swappedResizes: Vector2i[] = [];
        let finishInit: (ok: boolean) => void = () => undefined;
        const candidate: IBTDemo = {
            init: () => new Promise<boolean>((resolve) => (finishInit = resolve)),
            update: () => undefined,
            render: () => undefined,
            onDisplayResize: (size) => swappedResizes.push(size),
        };
        const swap = BTAPI.instance.hotReplaceDemo(candidate);

        engine.resizeParent(900, 300);
        vi.advanceTimersByTime(RESIZE_SETTLE_MS);
        engine.frame(1000 / 60);
        finishInit(true);

        await expect(swap).resolves.toBe(true);
        expect(resizes).toEqual([new Vector2i(450, 150)]);
        expect(swappedResizes).toEqual([new Vector2i(450, 150)]);
    });

    it('rejects a display-tier effect', async () => {
        await boot(1280, 300);

        expect(() => BTAPI.instance.effectAdd({ tier: 'display' } as Effect)).toThrow('Display-tier effects');
    });

    it('fails init when configure() also sets a fixed size', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        onTestFinished(() => error.mockRestore());

        await expect(
            startEngine({
                read: () => 0,
                configure: { responsiveDisplay: { height: 150 }, drawingBufferSize: new Vector2i(640, 300) },
                parent: { width: 800, height: 300 },
            }),
        ).rejects.toThrow('BTAPI.init() returned false');
        expect(error).toHaveBeenCalledWith(expect.stringContaining('combined with drawingBufferSize'));
    });

    it('fails init when the parent has no height', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        onTestFinished(() => error.mockRestore());

        await expect(
            startEngine({
                read: () => 0,
                configure: { responsiveDisplay: { height: 150 } },
                parent: { width: 800, height: 0 },
            }),
        ).rejects.toThrow('BTAPI.init() returned false');
        expect(error).toHaveBeenCalledWith(expect.stringContaining('needs the canvas'));
    });
});

describe('ResponsiveDisplay.sizeAtInit', () => {
    it('fails when the canvas has no parent element', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        onTestFinished(() => error.mockRestore());

        const canvas = { parentElement: null } as HTMLCanvasElement;

        expect(new ResponsiveDisplay({} as BTAPI).sizeAtInit(canvas, { height: 150 })).toBe(false);
        expect(error).toHaveBeenCalledWith(expect.stringContaining('the canvas has none'));
    });
});
