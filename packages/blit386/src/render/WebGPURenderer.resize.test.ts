/**
 * Tests for {@link WebGPURenderer#resize} (the responsive display mode): the canvas, the viewport uniforms and the
 * size-dependent frame textures follow the new size, while registered effects stay.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    createMockGPUCanvasContext,
    createMockGPUDevice,
    installMockNavigatorGPU,
    uninstallMockNavigatorGPU,
} from '../__test__/webgpu-mock';
import { Palette } from '../assets/Palette';
import { Color32 } from '../utils/Color32';
import { Vector2i } from '../utils/Vector2i';
import type { Effect } from './effects/Effect';
import { WebGPURenderer } from './WebGPURenderer';

/**
 * Builds a pixel-tier stub effect that records the source size it is given each frame.
 *
 * @returns The stub and its recorded sizes.
 */
function createSizeRecordingEffect(): { effect: Effect; sizes: Vector2i[]; dispose: ReturnType<typeof vi.fn> } {
    const sizes: Vector2i[] = [];
    const dispose = vi.fn();

    return {
        sizes,
        dispose,
        effect: {
            tier: 'pixel',
            init: () => undefined,
            updateUniforms: (_deltaMs, sourceSize) => sizes.push(sourceSize.clone()),
            encodePass: () => undefined,
            dispose,
        },
    };
}

/**
 * Renders one empty frame.
 *
 * @param renderer - Initialized renderer with a palette.
 */
function renderFrame(renderer: WebGPURenderer): void {
    renderer.beginFrame();
    renderer.drawPixel(new Vector2i(0, 0), 1);
    renderer.endFrame(16);
}

describe('WebGPURenderer.resize', () => {
    beforeEach(() => {
        installMockNavigatorGPU();
    });

    afterEach(() => {
        uninstallMockNavigatorGPU();
    });

    it('resizes the canvas, rewrites the viewport uniforms and rebuilds frame textures at the new size', async () => {
        const device = createMockGPUDevice();
        const canvas = { width: 320, height: 240 } as HTMLCanvasElement;
        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(canvas), new Vector2i(320, 240));
        const palette = new Palette(4);

        palette.set(1, Color32.white);
        await renderer.init();
        renderer.setPalette(palette);
        renderFrame(renderer);

        const writeBuffer = vi.spyOn(device.queue, 'writeBuffer');
        const createTexture = vi.spyOn(device, 'createTexture');

        renderer.resize(new Vector2i(200, 100));

        expect([canvas.width, canvas.height]).toEqual([200, 100]);

        const viewportWrites = writeBuffer.mock.calls.filter(
            ([, , data]) => data instanceof Float32Array && data.length === 2 && data[0] === 200 && data[1] === 100,
        );

        expect(viewportWrites.length).toBeGreaterThanOrEqual(2); // Primitive and sprite pipelines.

        renderFrame(renderer);

        const sizes = createTexture.mock.calls.map(([descriptor]) => {
            const size = descriptor.size as GPUExtent3DDict;

            return [size.width, size.height];
        });

        expect(sizes).toContainEqual([200, 100]);
        expect(sizes).not.toContainEqual([320, 240]);
    });

    it('keeps registered effects and hands them the new size', async () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );
        const palette = new Palette(4);
        const { effect, sizes, dispose } = createSizeRecordingEffect();

        await renderer.init();
        renderer.setPalette(palette);
        renderer.addEffect(effect);
        renderFrame(renderer);
        renderer.resize(new Vector2i(160, 90));
        renderFrame(renderer);

        expect(dispose).not.toHaveBeenCalled();
        expect(sizes.at(0)).toEqual(new Vector2i(320, 240));
        expect(sizes.at(-1)).toEqual(new Vector2i(160, 90));
    });
});
