/**
 * Tests for {@link SoftwareRenderer#resize} (the responsive display mode): the output canvas, the logical canvas and
 * the RGBA frame follow the new size, and drawing reaches the new area.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Palette } from '../assets/Palette';
import { Color32 } from '../utils/Color32';
import { Vector2i } from '../utils/Vector2i';
import { SoftwareRenderer } from './SoftwareRenderer';

/** Frame data the logical context last received through `putImageData`. */
let lastFrame: { data: Uint8ClampedArray; width: number; height: number } | null = null;

/**
 * Builds a 2D context stub with the members the software renderer calls.
 *
 * @returns A minimal `CanvasRenderingContext2D` stand-in.
 */
function make2DContext(): object {
    return {
        imageSmoothingEnabled: true,
        createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
        putImageData: (frame: typeof lastFrame) => {
            lastFrame = frame;
        },
        clearRect: () => undefined,
        drawImage: () => undefined,
        fillRect: () => undefined,
    };
}

/** `OffscreenCanvas` stand-in whose 2D context carries the members the software renderer calls. */
class FakeOffscreenCanvas {
    /**
     * @param width - Canvas width.
     * @param height - Canvas height.
     */
    constructor(
        public width: number,
        public height: number,
    ) {}

    /**
     * @returns The 2D context stub.
     */
    getContext(): object {
        return make2DContext();
    }
}

describe('SoftwareRenderer.resize', () => {
    beforeEach(() => {
        lastFrame = null;
        vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('resizes both canvases and draws into a frame of the new size', async () => {
        const outputContext = make2DContext() as { imageSmoothingEnabled: boolean };
        const canvas = { width: 0, height: 0, getContext: () => outputContext } as unknown as HTMLCanvasElement;
        const renderer = new SoftwareRenderer(canvas, new Vector2i(4, 4));
        const palette = new Palette(4);

        palette.set(1, Color32.white);
        await renderer.init();
        renderer.setPalette(palette);

        // A real canvas turns smoothing back on when its size is set; stand in for that.
        outputContext.imageSmoothingEnabled = true;
        renderer.resize(new Vector2i(6, 3));

        expect([canvas.width, canvas.height]).toEqual([6, 3]);
        expect(outputContext.imageSmoothingEnabled).toBe(false);

        renderer.beginFrame();
        renderer.drawPixel(new Vector2i(5, 2), 1);
        renderer.endFrame();

        expect(lastFrame?.width).toBe(6);
        expect(lastFrame?.height).toBe(3);

        const index = (2 * 6 + 5) * 4;

        expect(Array.from(lastFrame?.data.slice(index, index + 4) ?? [])).toEqual([255, 255, 255, 255]);
    });
});
