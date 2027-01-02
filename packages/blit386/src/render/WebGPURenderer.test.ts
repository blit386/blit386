/**
 * Unit tests for {@link WebGPURenderer}.
 *
 * Exercises the engine's WebGPU render coordinator:
 * - constructor behavior and pre-initialization safety
 * - camera state ownership and copy semantics
 * - successful renderer initialization and repeated frame lifecycles
 * - delegation of palette-indexed primitive drawing calls during active frames
 * - palette enforcement (beginFrame throws without active palette)
 * - palette dirty-flag auto-propagation (mutations visible without re-calling setPalette)
 * - frame capture flow and error handling during presentation
 *
 * The suite uses mocked WebGPU devices, contexts, and browser image APIs so
 * frame submission and capture paths can be validated without real GPU access.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubDynamicRange } from '../__test__/dynamicRangeFixture';
import {
    createMockGPUCanvasContext,
    createMockGPUDevice,
    createMockGPUTexture,
    installMockNavigatorGPU,
    uninstallMockNavigatorGPU,
} from '../__test__/webgpu-mock';
import type { BitmapFont } from '../assets/BitmapFont';
import { Palette } from '../assets/Palette';
import { CycleEffect, PaletteEffectManager } from '../assets/PaletteEffect';
import type { SpriteSheet } from '../assets/SpriteSheet';
import { HDR_CANVAS_FORMAT } from '../core/WebGPUContext';
import { Color32 } from '../utils/Color32';
import { Rect2i } from '../utils/Rect2i';
import { Vector2i } from '../utils/Vector2i';
import type { Effect } from './effects/Effect';
import type { PrimitivePipeline } from './PrimitivePipeline';
import type { SceneBatch } from './SceneBatch';
import type { SpritePipeline } from './SpritePipeline';
import { WebGPURenderer } from './WebGPURenderer';

/**
 * Internal pipeline batches on {@link WebGPURenderer} (compile-time private, runtime-accessible).
 * Overlay pipelines are lazily allocated, so their fields may be `null` until overlay is
 * enabled at init or the matching draw method is first called.
 */
type PipelineAccess = {
    primitives: PrimitivePipeline;
    overlayPrimitives: PrimitivePipeline | null;
    overlayTopPrimitives: PrimitivePipeline | null;
    sprites: SpritePipeline;
    overlaySprites: SpritePipeline | null;
    overlayTopSprites: SpritePipeline | null;
};

/**
 * Returns the six scene-pass pipeline batches for encode-order and routing tests.
 *
 * @param renderer - Initialized {@link WebGPURenderer}.
 * @returns Primitive, sprite, overlay, and overlay-top pipeline instances.
 */
function getRendererPipelines(renderer: WebGPURenderer): PipelineAccess {
    const internals = renderer as unknown as {
        scene: SceneBatch;
        overlay: {
            tiers: [PrimitivePipeline | null, SpritePipeline | null, PrimitivePipeline | null, SpritePipeline | null];
        };
    };

    // Getters, so a lazily allocated overlay pipeline is read live, as it was off the renderer itself.
    return {
        get primitives() {
            return internals.scene.primitives;
        },
        get sprites() {
            return internals.scene.sprites;
        },
        get overlayPrimitives() {
            return internals.overlay.tiers[0];
        },
        get overlayTopPrimitives() {
            return internals.overlay.tiers[2];
        },
        get overlaySprites() {
            return internals.overlay.tiers[1];
        },
        get overlayTopSprites() {
            return internals.overlay.tiers[3];
        },
    };
}

/**
 * Asserts a lazily-allocated overlay pipeline field is non-null and returns it, for tests
 * that rely on eager allocation (overlay enabled at construction/init).
 *
 * @param pipeline - Overlay pipeline field value, expected to already be allocated.
 * @returns The non-null pipeline instance.
 */
function requirePipeline<T>(pipeline: T | null): T {
    if (!pipeline) {
        throw new Error('Expected overlay pipeline to be allocated.');
    }

    return pipeline;
}

/** Creates a small 16-color test palette with known color assignments. */
function createTestPalette(): Palette {
    const palette = new Palette(16);

    palette.set(1, Color32.black);
    palette.set(2, Color32.red);
    palette.set(3, Color32.green);
    palette.set(4, Color32.blue);
    palette.set(5, Color32.yellow);
    palette.set(6, Color32.cyan);
    palette.set(7, Color32.magenta);
    palette.set(8, Color32.white);

    return palette;
}

describe('WebGPURenderer constructor', () => {
    it('creates an instance with mock objects', () => {
        const device = createMockGPUDevice();
        const context = createMockGPUCanvasContext();
        const displaySize = new Vector2i(320, 240);
        const renderer = new WebGPURenderer(device, context, displaySize);

        expect(renderer).toBeDefined();
        expect(renderer).toBeInstanceOf(WebGPURenderer);
    });
});

describe('pre-initialization methods', () => {
    it('setClearColor does not throw', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        expect(() => {
            renderer.setClearColor(1);
        }).not.toThrow();
    });

    it('setCameraOffset does not throw', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        expect(() => {
            renderer.setCameraOffset(new Vector2i(10, 20));
        }).not.toThrow();
    });

    it('getCameraOffset returns a zero vector initially', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );
        const offset = renderer.getCameraOffset();

        expect(offset.x).toBe(0);
        expect(offset.y).toBe(0);
    });

    it('resetCamera sets camera back to zero', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        renderer.setCameraOffset(new Vector2i(50, 75));
        renderer.resetCamera();

        const offset = renderer.getCameraOffset();

        expect(offset.x).toBe(0);
        expect(offset.y).toBe(0);
    });

    it('beginFrame throws without active palette', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        expect(() => {
            renderer.beginFrame();
        }).toThrow('No palette set yet. Call BT.paletteSet');
    });

    it('beginFrame succeeds with active palette', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        renderer.setPalette(createTestPalette());

        expect(() => {
            renderer.beginFrame();
        }).not.toThrow();
    });
});

describe('camera operations', () => {
    it('getCameraOffset returns a copy, not the internal reference', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        renderer.setCameraOffset(new Vector2i(42, 84));

        const offset = renderer.getCameraOffset();

        expect(offset.x).toBe(42);
        expect(offset.y).toBe(84);

        // Modifying the returned copy should not change the internal state.
        offset.set(999, 999);

        const offsetAgain = renderer.getCameraOffset();

        expect(offsetAgain.x).toBe(42);
        expect(offsetAgain.y).toBe(84);
    });

    it('setCameraOffset stores the offset correctly', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        renderer.setCameraOffset(new Vector2i(100, 200));

        const offset = renderer.getCameraOffset();

        expect(offset.x).toBe(100);
        expect(offset.y).toBe(200);
    });

    it('setCameraOffset clones the input vector', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );
        const input = new Vector2i(30, 60);

        renderer.setCameraOffset(input);

        // Modifying the input vector should not affect the renderer.
        input.set(999, 999);

        const offset = renderer.getCameraOffset();

        expect(offset.x).toBe(30);
        expect(offset.y).toBe(60);
    });
});

describe('palette enforcement', () => {
    it('setPalette stores and returns palette', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );
        const palette = createTestPalette();

        renderer.setPalette(palette);

        const result = renderer.getPalette();

        expect(result).not.toBeNull();
        expect(result).not.toBe(palette);
        expect(result?.size).toBe(palette.size);
        expect(result?.get(1)).toEqual(palette.get(1));
        expect(result?.get(8)).toEqual(palette.get(8));
    });

    it('getPalette returns null when no palette is set', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        expect(renderer.getPalette()).toBeNull();
    });
});

describe('with initialized renderer', () => {
    const device = createMockGPUDevice();
    const context = createMockGPUCanvasContext();
    const displaySize = new Vector2i(320, 240);
    const renderer = new WebGPURenderer(device, context, displaySize);

    beforeAll(async () => {
        installMockNavigatorGPU();

        const result = await renderer.init();

        expect(result).toBe(true);

        renderer.setPalette(createTestPalette());
    });

    afterAll(() => {
        uninstallMockNavigatorGPU();
    });

    it('init returns true on success', async () => {
        const r = new WebGPURenderer(device, context, displaySize);
        const result = await r.init();

        expect(result).toBe(true);
    });

    it('endFrame completes without error', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.endFrame(0);
        }).not.toThrow();
    });

    it('beginFrame + endFrame cycle works', () => {
        expect(() => {
            renderer.beginFrame();
            renderer.endFrame(0);
        }).not.toThrow();
    });

    it('multiple frame cycles work without error', () => {
        expect(() => {
            for (let i = 0; i < 5; i++) {
                renderer.beginFrame();
                renderer.endFrame(0);
            }
        }).not.toThrow();
    });

    it('drawPixel delegates without throwing at (10,10)', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.drawPixel(new Vector2i(10, 10), 2);
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('drawPixel delegates without throwing at (15,25)', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.drawPixel(new Vector2i(15, 25), 3);
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('drawRectFill delegates without throwing', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.drawRectFill(new Rect2i(5, 5, 20, 20), 4);
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('drawLine delegates without throwing', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.drawLine(new Vector2i(0, 0), new Vector2i(50, 50), 5);
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('drawRect delegates without throwing', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.drawRect(new Rect2i(10, 10, 30, 30), 6);
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('clearRect delegates without throwing', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.clearRect(new Rect2i(0, 0, 320, 240), 1);
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('setClearColor works within a frame', () => {
        renderer.beginFrame();

        expect(() => {
            renderer.setClearColor(4);
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('camera operations work within a frame cycle', () => {
        renderer.beginFrame();
        renderer.setCameraOffset(new Vector2i(50, 50));
        renderer.drawRectFill(new Rect2i(0, 0, 10, 10), 2);
        renderer.resetCamera();

        expect(() => {
            renderer.endFrame(0);
        }).not.toThrow();
    });

    it('drawSprite delegates without throwing', () => {
        renderer.beginFrame();

        const mockTexture = {
            createView: () => ({}),
            width: 8,
            height: 8,
        } as unknown as GPUTexture;

        const mockSheet = {
            getTexture: () => mockTexture,
            getUVs: () => ({ u0: 0, v0: 0, u1: 1, v1: 1 }),
            getUVsTo: (
                _rect: Rect2i,
                out: { u0: number; v0: number; u1: number; v1: number },
            ): { u0: number; v0: number; u1: number; v1: number } => {
                out.u0 = 0;
                out.v0 = 0;
                out.u1 = 1;
                out.v1 = 1;

                return out;
            },
        } as unknown as SpriteSheet;

        expect(() => {
            renderer.drawSprite(mockSheet, new Rect2i(0, 0, 8, 8), new Vector2i(10, 10));
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('drawBitmapText delegates without throwing', () => {
        renderer.beginFrame();

        // Empty text - loop does not execute so glyph methods are never called.
        const mockFont = {
            getSpriteSheet: () => ({}),
            getGlyphByCode: () => null,
        } as unknown as BitmapFont;

        expect(() => {
            renderer.drawBitmapText(mockFont, new Vector2i(0, 0), '');
        }).not.toThrow();

        renderer.endFrame(0);
    });

    it('drawBarFill routes fills to overlayPrimitives, not primitives', () => {
        const pipelines = getRendererPipelines(renderer);
        const sceneFill = vi.spyOn(pipelines.primitives, 'drawRectFill');
        const overlayFill = vi.spyOn(requirePipeline(pipelines.overlayPrimitives), 'drawRectFill');
        const overlayTopFill = vi.spyOn(requirePipeline(pipelines.overlayTopPrimitives), 'drawRectFill');
        const rect = new Rect2i(1, 2, 8, 8);

        renderer.beginFrame();
        renderer.drawRectFill(rect, 2);
        renderer.drawBarFill(rect, 5);
        renderer.drawBarFillOnTop(rect, 6);
        renderer.endFrame(0);

        expect(sceneFill).toHaveBeenCalledOnce();
        expect(sceneFill).toHaveBeenCalledWith(rect, 2);
        expect(overlayFill).toHaveBeenCalledOnce();
        expect(overlayFill).toHaveBeenCalledWith(rect, 5);
        expect(overlayTopFill).toHaveBeenCalledOnce();
        expect(overlayTopFill).toHaveBeenCalledWith(rect, 6);
    });

    it('drawLabel routes text to overlaySprites, not sprites', () => {
        const pipelines = getRendererPipelines(renderer);
        const sceneText = vi.spyOn(pipelines.sprites, 'drawBitmapText');
        const overlayText = vi.spyOn(requirePipeline(pipelines.overlaySprites), 'drawBitmapText');
        const overlayTopText = vi.spyOn(requirePipeline(pipelines.overlayTopSprites), 'drawBitmapText');
        const mockFont = {
            getSpriteSheet: () => ({}),
            getGlyphByCode: () => null,
        } as unknown as BitmapFont;

        renderer.beginFrame();
        renderer.drawBitmapText(mockFont, new Vector2i(0, 0), '');
        renderer.drawLabel(mockFont, new Vector2i(4, 4), '');
        renderer.drawLabelOnTop(mockFont, new Vector2i(8, 8), 'Tip');
        renderer.endFrame(0);

        expect(sceneText).toHaveBeenCalledOnce();
        expect(sceneText).toHaveBeenCalledWith(mockFont, new Vector2i(0, 0), '', 0);
        expect(overlayText).toHaveBeenCalledOnce();
        expect(overlayText).toHaveBeenCalledWith(mockFont, new Vector2i(4, 4), '', 0);
        expect(overlayTopText).toHaveBeenCalledOnce();
        expect(overlayTopText).toHaveBeenCalledWith(mockFont, new Vector2i(8, 8), 'Tip', 0);
    });

    it('encodes scene pass as primitives, sprites, then overlay batches', () => {
        const pipelines = getRendererPipelines(renderer);
        const encodeOrder: string[] = [];

        vi.spyOn(pipelines.primitives, 'encodeRange').mockImplementation(() => {
            encodeOrder.push('primitives');
        });
        vi.spyOn(pipelines.sprites, 'encodeBatches').mockImplementation(() => {
            encodeOrder.push('sprites');
        });
        vi.spyOn(requirePipeline(pipelines.overlayPrimitives), 'encodePass').mockImplementation(() => {
            encodeOrder.push('overlayPrimitives');
        });
        vi.spyOn(requirePipeline(pipelines.overlaySprites), 'encodePass').mockImplementation(() => {
            encodeOrder.push('overlaySprites');
        });
        vi.spyOn(requirePipeline(pipelines.overlayTopPrimitives), 'encodePass').mockImplementation(() => {
            encodeOrder.push('overlayTopPrimitives');
        });
        vi.spyOn(requirePipeline(pipelines.overlayTopSprites), 'encodePass').mockImplementation(() => {
            encodeOrder.push('overlayTopSprites');
        });

        const mockFont = {
            getSpriteSheet: () => ({}),
            getGlyphByCode: () => null,
        } as unknown as BitmapFont;

        renderer.beginFrame();
        renderer.drawRectFill(new Rect2i(0, 0, 4, 4), 2);
        renderer.drawBitmapText(mockFont, new Vector2i(0, 0), '');
        renderer.drawBarFill(new Rect2i(0, 220, 320, 16), 1);
        renderer.drawLabel(mockFont, new Vector2i(5, 225), 'HUD');
        renderer.drawBarFillOnTop(new Rect2i(10, 200, 20, 13), 1);
        renderer.drawLabelOnTop(mockFont, new Vector2i(14, 200), '7');
        renderer.endFrame(0);

        expect(encodeOrder).toEqual([
            'primitives',
            'sprites',
            'overlayPrimitives',
            'overlaySprites',
            'overlayTopPrimitives',
            'overlayTopSprites',
        ]);
    });

    it('resets overlay batches on beginFrame', () => {
        const pipelines = getRendererPipelines(renderer);
        const overlayPrimitiveReset = vi.spyOn(requirePipeline(pipelines.overlayPrimitives), 'reset');
        const overlayTopPrimitiveReset = vi.spyOn(requirePipeline(pipelines.overlayTopPrimitives), 'reset');
        const overlaySpriteReset = vi.spyOn(requirePipeline(pipelines.overlaySprites), 'reset');
        const overlayTopSpriteReset = vi.spyOn(requirePipeline(pipelines.overlayTopSprites), 'reset');

        renderer.beginFrame();

        expect(overlayPrimitiveReset).toHaveBeenCalledOnce();
        expect(overlayTopPrimitiveReset).toHaveBeenCalledOnce();
        expect(overlaySpriteReset).toHaveBeenCalledOnce();
        expect(overlayTopSpriteReset).toHaveBeenCalledOnce();

        renderer.endFrame(0);
    });

    it('aggregates overflow and submitted vertices across scene pipelines', () => {
        renderer.beginFrame();
        renderer.drawRectFill(new Rect2i(0, 0, 10, 10), 1);
        renderer.drawBarFill(new Rect2i(0, 220, 320, 16), 2);

        const diagnostics = renderer.getFrameDiagnostics();

        expect(diagnostics.primitiveSubmittedVertices).toBe(12);
        expect(diagnostics.spriteSubmittedVertices).toBe(0);
        expect(diagnostics.primitiveOverflowCount).toBe(0);
        expect(diagnostics.spriteOverflowCount).toBe(0);

        renderer.endFrame(0);
    });

    it('returns zeros after beginFrame clears prior frame pipeline state', () => {
        renderer.beginFrame();
        renderer.drawRectFill(new Rect2i(0, 0, 10, 10), 1);
        renderer.endFrame(0);

        renderer.beginFrame();

        expect(renderer.getFrameDiagnostics()).toEqual({
            primitiveOverflowCount: 0,
            spriteOverflowCount: 0,
            primitiveSubmittedVertices: 0,
            spriteSubmittedVertices: 0,
        });

        renderer.endFrame(0);
    });
});

describe('lazy overlay pipelines', () => {
    it('does not construct GPU buffers for overlay pipelines when overlay is disabled at init', async () => {
        installMockNavigatorGPU();

        try {
            const enabledDevice = createMockGPUDevice();
            const enabledCreateBuffer = vi.spyOn(enabledDevice, 'createBuffer');
            const enabledRenderer = new WebGPURenderer(
                enabledDevice,
                createMockGPUCanvasContext(),
                new Vector2i(320, 240),
                undefined,
                'nearest',
                true,
            );

            expect(await enabledRenderer.init()).toBe(true);

            const disabledDevice = createMockGPUDevice();
            const disabledCreateBuffer = vi.spyOn(disabledDevice, 'createBuffer');
            const disabledRenderer = new WebGPURenderer(
                disabledDevice,
                createMockGPUCanvasContext(),
                new Vector2i(320, 240),
                undefined,
                'nearest',
                false,
            );

            expect(await disabledRenderer.init()).toBe(true);

            // Each of the four overlay pipelines (2 x PrimitivePipeline, 2 x SpritePipeline)
            // creates exactly one uniform buffer and one vertex buffer when allocated -
            // 8 createBuffer calls saved in total when overlay stays disabled at init.
            expect(enabledCreateBuffer.mock.calls.length - disabledCreateBuffer.mock.calls.length).toBe(8);

            const disabledPipelines = getRendererPipelines(disabledRenderer);

            expect(disabledPipelines.overlayPrimitives).toBeNull();
            expect(disabledPipelines.overlayTopPrimitives).toBeNull();
            expect(disabledPipelines.overlaySprites).toBeNull();
            expect(disabledPipelines.overlayTopSprites).toBeNull();
        } finally {
            uninstallMockNavigatorGPU();
        }
    });

    it('lazily allocates overlayPrimitives on first drawBarFill, exactly once', async () => {
        installMockNavigatorGPU();

        try {
            const renderer = new WebGPURenderer(
                createMockGPUDevice(),
                createMockGPUCanvasContext(),
                new Vector2i(320, 240),
                undefined,
                'nearest',
                false,
            );

            expect(await renderer.init()).toBe(true);
            renderer.setPalette(createTestPalette());

            expect(getRendererPipelines(renderer).overlayPrimitives).toBeNull();

            renderer.beginFrame();
            renderer.drawBarFill(new Rect2i(0, 0, 4, 4), 1);

            const firstInstance = getRendererPipelines(renderer).overlayPrimitives;

            expect(firstInstance).not.toBeNull();

            renderer.drawBarFill(new Rect2i(4, 4, 4, 4), 1);

            expect(getRendererPipelines(renderer).overlayPrimitives).toBe(firstInstance);

            renderer.endFrame(0);
        } finally {
            uninstallMockNavigatorGPU();
        }
    });

    it('lazily allocates overlaySprites on first drawLabel, exactly once', async () => {
        installMockNavigatorGPU();

        try {
            const renderer = new WebGPURenderer(
                createMockGPUDevice(),
                createMockGPUCanvasContext(),
                new Vector2i(320, 240),
                undefined,
                'nearest',
                false,
            );

            expect(await renderer.init()).toBe(true);
            renderer.setPalette(createTestPalette());

            expect(getRendererPipelines(renderer).overlaySprites).toBeNull();

            const mockFont = {
                getSpriteSheet: () => ({}),
                getGlyphByCode: () => null,
            } as unknown as BitmapFont;

            renderer.beginFrame();
            renderer.drawLabel(mockFont, new Vector2i(0, 0), '');

            const firstInstance = getRendererPipelines(renderer).overlaySprites;

            expect(firstInstance).not.toBeNull();

            renderer.drawLabel(mockFont, new Vector2i(4, 4), '');

            expect(getRendererPipelines(renderer).overlaySprites).toBe(firstInstance);

            renderer.endFrame(0);
        } finally {
            uninstallMockNavigatorGPU();
        }
    });

    it('getFrameDiagnostics reports correctly with overlay pipelines unallocated', async () => {
        installMockNavigatorGPU();

        try {
            const renderer = new WebGPURenderer(
                createMockGPUDevice(),
                createMockGPUCanvasContext(),
                new Vector2i(320, 240),
                undefined,
                'nearest',
                false,
            );

            expect(await renderer.init()).toBe(true);
            renderer.setPalette(createTestPalette());

            renderer.beginFrame();
            renderer.drawRectFill(new Rect2i(0, 0, 10, 10), 1);

            expect(renderer.getFrameDiagnostics()).toEqual({
                primitiveOverflowCount: 0,
                spriteOverflowCount: 0,
                primitiveSubmittedVertices: 6,
                spriteSubmittedVertices: 0,
            });

            renderer.endFrame(0);
        } finally {
            uninstallMockNavigatorGPU();
        }
    });

    it('recovers from a first-use overlay pipeline allocation failure without crashing', async () => {
        installMockNavigatorGPU();

        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            const device = createMockGPUDevice();
            const renderer = new WebGPURenderer(
                device,
                createMockGPUCanvasContext(),
                new Vector2i(320, 240),
                undefined,
                'nearest',
                false,
            );

            expect(await renderer.init()).toBe(true);
            renderer.setPalette(createTestPalette());

            // Fail only the overlay pipeline's first GPU buffer creation (the core
            // primitives/sprites buffers were already created during init() above).
            vi.spyOn(device, 'createBuffer').mockImplementationOnce(() => {
                throw new Error('mock GPU buffer allocation failure');
            });

            renderer.beginFrame();

            expect(() => {
                renderer.drawBarFill(new Rect2i(0, 0, 4, 4), 1);
            }).not.toThrow();

            // Let the rejected init() promise's .catch() handler run.
            await Promise.resolve();
            await Promise.resolve();

            expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('overlayPrimitives'), expect.any(Error));
            expect(getRendererPipelines(renderer).overlayPrimitives).toBeNull();

            expect(() => {
                renderer.endFrame(0);
            }).not.toThrow();

            // A later draw call retries construction and succeeds now that
            // createBuffer is no longer mocked to throw.
            renderer.beginFrame();
            renderer.drawBarFill(new Rect2i(0, 0, 4, 4), 1);

            expect(getRendererPipelines(renderer).overlayPrimitives).not.toBeNull();

            expect(() => {
                renderer.endFrame(0);
            }).not.toThrow();
        } finally {
            consoleError.mockRestore();
            uninstallMockNavigatorGPU();
        }
    });
});

describe('resolveClearColor fallbacks', () => {
    it('returns black (no throw) when no palette is set', async () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));

        installMockNavigatorGPU();

        await r.init();

        // No setPalette() call - endFrame() resolves clear color to black via fallback.
        expect(() => r.endFrame(0)).not.toThrow();

        uninstallMockNavigatorGPU();
    });

    it('returns black (no throw) when palette.get throws', async () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));

        installMockNavigatorGPU();

        await r.init();

        // Spy on the prototype so the reference stored by setPalette also throws.
        const getSpy = vi.spyOn(Palette.prototype, 'get').mockImplementation(() => {
            throw new Error('get error');
        });

        r.setPalette(createTestPalette());

        expect(() => r.endFrame(0)).not.toThrow();

        getSpy.mockRestore();
        uninstallMockNavigatorGPU();
    });
});

describe('frame capture', () => {
    it('captureFrame returns a promise', async () => {
        const device = createMockGPUDevice();

        // Add copyTextureToBuffer to mock command encoder.
        const originalCreate = device.createCommandEncoder.bind(device);

        vi.spyOn(device, 'createCommandEncoder').mockImplementation(() => {
            const encoder = originalCreate();
            (encoder as unknown as Record<string, unknown>).copyTextureToBuffer = vi.fn();

            return encoder;
        });

        const context = createMockGPUCanvasContext();
        const renderer = new WebGPURenderer(device, context, new Vector2i(4, 4));

        installMockNavigatorGPU();

        vi.stubGlobal(
            'ImageData',
            class MockImageData {
                constructor(
                    public data: Uint8ClampedArray,
                    public width: number,
                    public height: number,
                ) {}
            },
        );

        vi.stubGlobal(
            'OffscreenCanvas',
            class MockOffscreenCanvas {
                getContext(): { putImageData: ReturnType<typeof vi.fn> } {
                    return { putImageData: vi.fn() };
                }
                async convertToBlob(): Promise<Blob> {
                    return new Blob(['test'], { type: 'image/png' });
                }
            },
        );

        await renderer.init();
        renderer.setPalette(createTestPalette());

        const promise = renderer.captureFrame();

        expect(promise).toBeInstanceOf(Promise);

        renderer.endFrame(0);

        await promise;

        vi.unstubAllGlobals();

        uninstallMockNavigatorGPU();
    });

    it('endFrame triggers capture when pending', async () => {
        const copyTextureToBufferFn = vi.fn();
        const device = createMockGPUDevice();

        // Override createCommandEncoder to include copyTextureToBuffer.
        const originalCreate = device.createCommandEncoder.bind(device);

        vi.spyOn(device, 'createCommandEncoder').mockImplementation(() => {
            const encoder = originalCreate();

            (encoder as unknown as Record<string, unknown>).copyTextureToBuffer = copyTextureToBufferFn;

            return encoder;
        });

        const context = createMockGPUCanvasContext();
        const renderer = new WebGPURenderer(device, context, new Vector2i(4, 4));

        installMockNavigatorGPU();

        await renderer.init();
        renderer.setPalette(createTestPalette());

        // Stub browser APIs for PNG conversion.
        vi.stubGlobal(
            'ImageData',
            class MockImageData {
                constructor(
                    public data: Uint8ClampedArray,
                    public width: number,
                    public height: number,
                ) {}
            },
        );

        vi.stubGlobal(
            'OffscreenCanvas',
            class MockOffscreenCanvas {
                getContext(): { putImageData: ReturnType<typeof vi.fn> } {
                    return { putImageData: vi.fn() };
                }
                async convertToBlob(): Promise<Blob> {
                    return new Blob(['test'], { type: 'image/png' });
                }
            },
        );

        const capturePromise = renderer.captureFrame();

        renderer.beginFrame();
        renderer.endFrame(0);

        const blob = await capturePromise;

        expect(copyTextureToBufferFn).toHaveBeenCalledOnce();
        expect(blob).toBeInstanceOf(Blob);
        expect(blob.type).toBe('image/png');

        vi.unstubAllGlobals();

        uninstallMockNavigatorGPU();
    });

    it('captureFrameAtDisplaySize and captureFrameForShortcut both resolve from the same frame', async () => {
        const copyTextureToBufferFn = vi.fn();
        const device = createMockGPUDevice();
        const originalCreate = device.createCommandEncoder.bind(device);

        vi.spyOn(device, 'createCommandEncoder').mockImplementation(() => {
            const encoder = originalCreate();

            (encoder as unknown as Record<string, unknown>).copyTextureToBuffer = copyTextureToBufferFn;

            return encoder;
        });

        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(4, 4));

        installMockNavigatorGPU();

        await renderer.init();
        renderer.setPalette(createTestPalette());

        vi.stubGlobal(
            'ImageData',
            class MockImageData {
                constructor(
                    public data: Uint8ClampedArray,
                    public width: number,
                    public height: number,
                ) {}
            },
        );

        vi.stubGlobal(
            'OffscreenCanvas',
            class MockOffscreenCanvas {
                getContext(): { putImageData: ReturnType<typeof vi.fn> } {
                    return { putImageData: vi.fn() };
                }
                async convertToBlob(): Promise<Blob> {
                    return new Blob(['test'], { type: 'image/png' });
                }
            },
        );

        // Two separate slots (BT-532): neither request supersedes the other.
        const publicCapture = renderer.captureFrameAtDisplaySize();
        const shortcutCapture = renderer.captureFrameForShortcut();

        renderer.beginFrame();
        renderer.endFrame(0);

        const blobs = await Promise.all([publicCapture, shortcutCapture]);

        expect(copyTextureToBufferFn).toHaveBeenCalledTimes(2);
        expect(blobs[0]).toBeInstanceOf(Blob);
        expect(blobs[1]).toBeInstanceOf(Blob);

        vi.unstubAllGlobals();
        uninstallMockNavigatorGPU();
    });

    it('rejects a pending display-size capture when init() re-runs and drops the resolve pass', async () => {
        const device = createMockGPUDevice();
        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(4, 4));

        installMockNavigatorGPU();

        await renderer.init();

        const publicCapture = renderer.captureFrameAtDisplaySize();
        const shortcutCapture = renderer.captureFrameForShortcut();

        // Device-loss recovery / teardown path: init() disposes resolvePass before
        // rebuilding it, so nothing can service the captures queued before it.
        await renderer.init();

        await expect(publicCapture).rejects.toThrow('renderer was reset');
        await expect(shortcutCapture).rejects.toThrow('renderer was reset');

        uninstallMockNavigatorGPU();
    });

    it('rejects a pending display-size capture on endFrame when the resolve pass is missing', async () => {
        const device = createMockGPUDevice();
        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(4, 4));

        installMockNavigatorGPU();

        await renderer.init();
        renderer.setPalette(createTestPalette());

        const publicCapture = renderer.captureFrameAtDisplaySize();

        // Simulate the resolvePass === null window submitFrame used to hang in.
        (renderer as unknown as { post: { resolvePass: unknown } }).post.resolvePass = null;

        renderer.beginFrame();
        renderer.endFrame(0);

        await expect(publicCapture).rejects.toThrow('resolve pass not initialized');

        uninstallMockNavigatorGPU();
    });

    it('endFrame does not call copyTextureToBuffer without pending capture', async () => {
        const copyTextureToBufferFn = vi.fn();
        const device = createMockGPUDevice();

        const originalCreate = device.createCommandEncoder.bind(device);

        vi.spyOn(device, 'createCommandEncoder').mockImplementation(() => {
            const encoder = originalCreate();
            (encoder as unknown as Record<string, unknown>).copyTextureToBuffer = copyTextureToBufferFn;

            return encoder;
        });

        const context = createMockGPUCanvasContext();
        const renderer = new WebGPURenderer(device, context, new Vector2i(320, 240));

        installMockNavigatorGPU();

        await renderer.init();
        renderer.setPalette(createTestPalette());

        renderer.beginFrame();
        renderer.endFrame(0);

        expect(copyTextureToBufferFn).not.toHaveBeenCalled();

        uninstallMockNavigatorGPU();
    });
});

describe('endFrame error paths', () => {
    it('recovers gracefully when getCurrentTexture throws', async () => {
        const device = createMockGPUDevice();

        const throwingContext = {
            ...createMockGPUCanvasContext(),
            getCurrentTexture: () => {
                throw new Error('Context lost');
            },
        } as unknown as GPUCanvasContext;

        const renderer = new WebGPURenderer(device, throwingContext, new Vector2i(320, 240));

        installMockNavigatorGPU();

        await renderer.init();
        renderer.setPalette(createTestPalette());

        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            renderer.beginFrame();
            renderer.drawRectFill(new Rect2i(0, 0, 10, 10), 2);

            expect(() => {
                renderer.endFrame(0);
            }).not.toThrow();

            expect(errorSpy).toHaveBeenCalledWith(
                expect.stringContaining('Failed to get current texture'),
                expect.any(Error),
            );

            // Should be able to start a new frame after error
            expect(() => {
                renderer.beginFrame();
            }).not.toThrow();
        } finally {
            errorSpy.mockRestore();

            uninstallMockNavigatorGPU();
        }
    });

    it('skips frame when texture has zero dimensions', async () => {
        const device = createMockGPUDevice();
        const zeroTextureContext = {
            ...createMockGPUCanvasContext(),
            getCurrentTexture: () => ({
                width: 0,
                height: 0,
                createView: () => ({ label: 'MockView' }),
            }),
        } as unknown as GPUCanvasContext;

        const renderer = new WebGPURenderer(device, zeroTextureContext, new Vector2i(320, 240));

        installMockNavigatorGPU();

        await renderer.init();
        renderer.setPalette(createTestPalette());

        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            renderer.beginFrame();

            expect(() => {
                renderer.endFrame(0);
            }).not.toThrow();

            expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('zero dimensions'));
        } finally {
            warnSpy.mockRestore();

            uninstallMockNavigatorGPU();
        }
    });
});

describe('init error paths', () => {
    it('returns false when pipeline creation throws', async () => {
        const throwingDevice = {
            ...createMockGPUDevice(),
            createShaderModule: () => {
                throw new Error('Shader compilation failed');
            },
        } as unknown as GPUDevice;

        const renderer = new WebGPURenderer(throwingDevice, createMockGPUCanvasContext(), new Vector2i(320, 240));

        installMockNavigatorGPU();

        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            const result = await renderer.init();

            expect(result).toBe(false);
            expect(errorSpy).toHaveBeenCalled();
        } finally {
            errorSpy.mockRestore();

            uninstallMockNavigatorGPU();
        }
    });
});

describe('palette dirty-flag auto-propagation', () => {
    it('setPalette stores a reference, not a clone', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );
        const palette = createTestPalette();

        renderer.setPalette(palette);

        // Mutate the original after setPalette - the renderer must see the change.
        palette.set(1, new Color32(99, 99, 99, 255));

        // getPalette() returns a clone, so compare by value rather than reference.
        expect(renderer.getPalette()?.get(1)).toEqual(new Color32(99, 99, 99, 255));
    });

    it('getPalette still returns a clone, not the internal reference', () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );
        const palette = createTestPalette();

        renderer.setPalette(palette);

        expect(renderer.getPalette()).not.toBe(palette);
    });

    it('palette.isDirty is cleared after endFrame uploads', async () => {
        const renderer = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
        );

        installMockNavigatorGPU();

        await renderer.init();

        const palette = new Palette(16);

        renderer.setPalette(palette);

        // Dirty the palette AFTER setPalette, simulating per-frame animation.
        palette.set(1, new Color32(200, 100, 50, 255));

        expect(palette.isDirty).toBe(true);

        renderer.beginFrame();
        renderer.endFrame(0);

        // Renderer must clear the dirty flag as part of the GPU upload.
        expect(palette.isDirty).toBe(false);

        uninstallMockNavigatorGPU();
    });

    it('palette.isDirty drives upload without requiring a new paletteSet call', async () => {
        const device = createMockGPUDevice();
        const writeBufferSpy = vi.spyOn(device.queue, 'writeBuffer');

        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(320, 240));

        installMockNavigatorGPU();

        await renderer.init();

        const palette = new Palette(16);

        renderer.setPalette(palette);

        // First frame - initial upload due to isPaletteDirty.
        renderer.beginFrame();
        renderer.endFrame(0);

        const callsAfterFirstFrame = writeBufferSpy.mock.calls.length;

        // Mutate palette without calling BT.paletteSet() again.
        palette.set(1, new Color32(255, 0, 128, 255));

        // Second frame - must re-upload because palette.isDirty is true.
        renderer.beginFrame();
        renderer.endFrame(0);

        expect(writeBufferSpy.mock.calls.length).toBeGreaterThan(callsAfterFirstFrame);

        writeBufferSpy.mockRestore();

        uninstallMockNavigatorGPU();
    });

    it('a slow CycleEffect only triggers a palette upload on step-crossing frames', async () => {
        const device = createMockGPUDevice();
        const writeBufferSpy = vi.spyOn(device.queue, 'writeBuffer');

        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(320, 240));

        installMockNavigatorGPU();

        await renderer.init();

        const palette = new Palette(16);

        renderer.setPalette(palette);

        // Baseline frame so the initial isPaletteDirty upload is out of the way.
        renderer.beginFrame();
        renderer.endFrame(0);

        writeBufferSpy.mockClear();

        // 1 step/sec over a 15-entry range: a 16ms tick accumulates 0.016 steps, so
        // nine 16ms ticks in a row never cross a whole step.
        let clockMs = 0;
        const manager = new PaletteEffectManager(() => clockMs);

        manager.add(new CycleEffect(1, 15, 1));

        for (let frame = 0; frame < 9; frame++) {
            clockMs += 16;
            manager.update(palette);
            renderer.beginFrame();
            renderer.endFrame(0);
        }

        expect(writeBufferSpy).not.toHaveBeenCalled();

        // Advance far enough to guarantee a step crossing on this frame.
        clockMs += 1000;
        manager.update(palette);
        renderer.beginFrame();
        renderer.endFrame(0);

        expect(writeBufferSpy).toHaveBeenCalledTimes(1);

        writeBufferSpy.mockRestore();

        uninstallMockNavigatorGPU();
    });

    it('clears staging slots past the new size after switching to a smaller palette (BT-624)', async () => {
        const device = createMockGPUDevice();
        const writeBufferSpy = vi.spyOn(device.queue, 'writeBuffer');

        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(320, 240));

        installMockNavigatorGPU();

        await renderer.init();

        const large = new Palette(32);

        for (let i = 1; i < 32; i++) {
            large.set(i, new Color32(255, 0, 0, 255));
        }

        renderer.setPalette(large);
        renderer.beginFrame();
        renderer.endFrame(0);

        renderer.setPalette(new Palette(16));
        renderer.beginFrame();
        renderer.endFrame(0);

        const paletteUploads = writeBufferSpy.mock.calls
            .map((call): unknown => call[2])
            .filter((data): data is Float32Array => data instanceof Float32Array && data.length === 256 * 4);
        const last = paletteUploads.at(-1);

        expect(last).toBeDefined();
        // Slot 20 (four floats) was red in the 32-color palette; it must read as zero (alpha 0, discarded) now.
        expect(Array.from(last?.subarray(20 * 4, 21 * 4) ?? [])).toEqual([0, 0, 0, 0]);

        writeBufferSpy.mockRestore();

        uninstallMockNavigatorGPU();
    });

    it('no GPU upload happens when palette is clean and isPaletteDirty is false', async () => {
        const device = createMockGPUDevice();
        const writeBufferSpy = vi.spyOn(device.queue, 'writeBuffer');

        const renderer = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(320, 240));

        installMockNavigatorGPU();

        await renderer.init();

        const palette = new Palette(16);

        renderer.setPalette(palette);

        // First frame - initial upload.
        renderer.beginFrame();
        renderer.endFrame(0);

        const callsAfterFirstFrame = writeBufferSpy.mock.calls.length;

        // No mutation - second frame should NOT upload.
        renderer.beginFrame();
        renderer.endFrame(0);

        expect(writeBufferSpy.mock.calls.length).toBe(callsAfterFirstFrame);

        writeBufferSpy.mockRestore();

        uninstallMockNavigatorGPU();
    });
});

describe('post-process effects', () => {
    // Install/uninstall via beforeEach/afterEach so an assertion failure in any
    // single test cannot leak the global navigator.gpu mock into the next one.
    beforeEach(() => {
        installMockNavigatorGPU();
    });

    afterEach(() => {
        uninstallMockNavigatorGPU();
    });

    /** Minimal stub effect that records lifecycle calls. */
    function createStubEffect(tier: Effect['tier'] = 'pixel'): Effect & {
        initSpy: ReturnType<typeof vi.fn>;
        updateSpy: ReturnType<typeof vi.fn>;
        encodeSpy: ReturnType<typeof vi.fn>;
        disposeSpy: ReturnType<typeof vi.fn>;
    } {
        const initSpy = vi.fn();
        const updateSpy = vi.fn();
        const encodeSpy = vi.fn();
        const disposeSpy = vi.fn();

        return {
            initSpy,
            updateSpy,
            encodeSpy,
            disposeSpy,
            tier,
            init: (device, format, displaySize) => initSpy(device, format, displaySize),
            updateUniforms: (deltaMs, sourceSize) => updateSpy(deltaMs, sourceSize),
            encodePass: (encoder, sourceView, destView) => encodeSpy(encoder, sourceView, destView),
            dispose: () => disposeSpy(),
        };
    }

    it('addEffect throws before init', () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));

        expect(() => r.addEffect(createStubEffect())).toThrow(/not initialized/);
    });

    it('removeEffect throws before init', () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));

        expect(() => r.removeEffect(createStubEffect())).toThrow(/not initialized/);
    });

    it('clearEffects throws before init', () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));

        expect(() => r.clearEffects()).toThrow(/not initialized/);
    });

    it('addEffect / clearEffects work after init', async () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));

        await r.init();

        const effect = createStubEffect();

        expect(() => r.addEffect(effect)).not.toThrow();
        expect(effect.initSpy).toHaveBeenCalledOnce();
        expect(() => r.clearEffects()).not.toThrow();
        expect(effect.disposeSpy).toHaveBeenCalledOnce();
    });

    it('passes the caller-supplied deltaMs to post-process effects and keeps no clock of its own', async () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));

        await r.init();
        r.setPalette(createTestPalette());

        const effect = createStubEffect('pixel');
        const nowSpy = vi.spyOn(performance, 'now');

        r.addEffect(effect);
        r.beginFrame();
        r.endFrame(250);

        expect(effect.updateSpy).toHaveBeenCalledWith(250, expect.anything());
        expect(nowSpy).not.toHaveBeenCalled();

        nowSpy.mockRestore();
    });

    it('endFrame uses scene + palette-resolve passes when no effects are registered', async () => {
        const device = createMockGPUDevice();
        const beginRenderPassCalls: unknown[] = [];

        const originalCreate = device.createCommandEncoder.bind(device);
        vi.spyOn(device, 'createCommandEncoder').mockImplementation(() => {
            const encoder = originalCreate();
            const original = encoder.beginRenderPass.bind(encoder);
            encoder.beginRenderPass = (descriptor) => {
                beginRenderPassCalls.push(descriptor);
                return original(descriptor);
            };
            return encoder;
        });

        const r = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(320, 240));

        await r.init();
        r.setPalette(createTestPalette());

        r.beginFrame();
        r.endFrame(0);

        // Logical scene (`r8uint`) then palette resolve/upscale to the swap chain.
        expect(beginRenderPassCalls).toHaveLength(2);
    });

    it('endFrame drives chain.encode for each registered effect', async () => {
        const device = createMockGPUDevice();
        const r = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(320, 240));

        await r.init();
        r.setPalette(createTestPalette());

        const effect = createStubEffect();
        r.addEffect(effect);

        r.beginFrame();
        r.endFrame(0);

        expect(effect.encodeSpy).toHaveBeenCalledTimes(1);
        expect(effect.updateSpy).toHaveBeenCalledTimes(1);

        // Second frame: another encode call.
        r.beginFrame();
        r.endFrame(0);

        expect(effect.encodeSpy).toHaveBeenCalledTimes(2);
    });

    it('endFrame drives every effect when multiple are stacked', async () => {
        const device = createMockGPUDevice();
        const r = new WebGPURenderer(device, createMockGPUCanvasContext(), new Vector2i(320, 240));

        await r.init();
        r.setPalette(createTestPalette());

        const effectA = createStubEffect();
        const effectB = createStubEffect();
        r.addEffect(effectA);
        r.addEffect(effectB);

        r.beginFrame();
        r.endFrame(0);

        expect(effectA.encodeSpy).toHaveBeenCalledTimes(1);
        expect(effectB.encodeSpy).toHaveBeenCalledTimes(1);
    });

    it('endFrame routes the scene pass into the chain offscreen target while active', async () => {
        const device = createMockGPUDevice();
        const beginRenderPassCalls: GPURenderPassDescriptor[] = [];

        const originalCreate = device.createCommandEncoder.bind(device);
        vi.spyOn(device, 'createCommandEncoder').mockImplementation(() => {
            const encoder = originalCreate();
            const original = encoder.beginRenderPass.bind(encoder);
            encoder.beginRenderPass = (descriptor) => {
                beginRenderPassCalls.push(descriptor);
                return original(descriptor);
            };
            return encoder;
        });

        const swapView = { label: 'swap-chain-view' } as unknown as GPUTextureView;
        const swapTexture = {
            width: 320,
            height: 240,
            createView: () => swapView,
        } as unknown as GPUTexture;
        const context = {
            ...createMockGPUCanvasContext(),
            getCurrentTexture: () => swapTexture,
        } as unknown as GPUCanvasContext;

        const r = new WebGPURenderer(device, context, new Vector2i(320, 240));

        await r.init();
        r.setPalette(createTestPalette());

        const effect = createStubEffect();
        r.addEffect(effect);

        r.beginFrame();
        r.endFrame(0);

        // The scene render pass must target the chain's offscreen view, NOT
        // the swap-chain view. The pixel effect reads that view and writes the
        // logical scene texture; palette resolve then targets the swap chain.
        const scenePass = beginRenderPassCalls[0];
        expect(scenePass).toBeDefined();
        const sceneAttachment = scenePass?.colorAttachments ? [...scenePass.colorAttachments][0] : undefined;
        expect(sceneAttachment?.view).not.toBe(swapView);

        const encodeArgs = effect.encodeSpy.mock.calls[0];
        expect(encodeArgs?.[1]).toBe(sceneAttachment?.view);
        expect(encodeArgs?.[2]).not.toBe(swapView);

        const resolvePass = beginRenderPassCalls[beginRenderPassCalls.length - 1];
        const resolveAttachment = resolvePass?.colorAttachments ? [...resolvePass.colorAttachments][0] : undefined;
        expect(resolveAttachment?.view).toBe(swapView);
    });

    it('endFrame routes palette resolve to the swap chain when no effects are registered', async () => {
        const device = createMockGPUDevice();
        const beginRenderPassCalls: GPURenderPassDescriptor[] = [];

        const originalCreate = device.createCommandEncoder.bind(device);
        vi.spyOn(device, 'createCommandEncoder').mockImplementation(() => {
            const encoder = originalCreate();
            const original = encoder.beginRenderPass.bind(encoder);
            encoder.beginRenderPass = (descriptor) => {
                beginRenderPassCalls.push(descriptor);
                return original(descriptor);
            };
            return encoder;
        });

        const swapView = { label: 'swap-chain-view' } as unknown as GPUTextureView;
        const swapTexture = {
            width: 320,
            height: 240,
            createView: () => swapView,
        } as unknown as GPUTexture;
        const context = {
            ...createMockGPUCanvasContext(),
            getCurrentTexture: () => swapTexture,
        } as unknown as GPUCanvasContext;

        const r = new WebGPURenderer(device, context, new Vector2i(320, 240));

        await r.init();
        r.setPalette(createTestPalette());

        r.beginFrame();
        r.endFrame(0);

        const scenePass = beginRenderPassCalls[0];
        const sceneAttachment = scenePass?.colorAttachments ? [...scenePass.colorAttachments][0] : undefined;

        expect(sceneAttachment?.view).not.toBe(swapView);

        const resolvePass = beginRenderPassCalls[1];
        const resolveAttachment = resolvePass?.colorAttachments ? [...resolvePass.colorAttachments][0] : undefined;
        expect(resolveAttachment?.view).toBe(swapView);
        expect(beginRenderPassCalls).toHaveLength(2);
    });

    it('addEffect throws for display-tier effects when drawingBufferSize is unset', async () => {
        const r = new WebGPURenderer(createMockGPUDevice(), createMockGPUCanvasContext(), new Vector2i(320, 240));
        await r.init();

        expect(() => r.addEffect(createStubEffect('display'))).toThrow(
            /display-tier effects require drawingBufferSize/,
        );
    });

    it('routes pixel and display effects into their respective chains when drawingBufferSize is set', async () => {
        const device = createMockGPUDevice();
        const displaySize = new Vector2i(320, 240);
        const drawingBufferSize = new Vector2i(640, 480);
        const r = new WebGPURenderer(device, createMockGPUCanvasContext(), displaySize, drawingBufferSize);

        await r.init();
        r.setPalette(createTestPalette());

        const pixelEffect = createStubEffect('pixel');
        const displayEffect = createStubEffect('display');

        r.addEffect(pixelEffect);
        r.addEffect(displayEffect);

        expect(pixelEffect.initSpy).toHaveBeenCalledOnce();
        expect(displayEffect.initSpy).toHaveBeenCalledOnce();
        expect(pixelEffect.initSpy.mock.calls[0]?.[1]).toBe('r8uint');
        expect(displayEffect.initSpy.mock.calls[0]?.[1]).not.toBe('r8uint');

        r.beginFrame();
        r.endFrame(0);

        expect(pixelEffect.encodeSpy).toHaveBeenCalledTimes(1);
        expect(displayEffect.encodeSpy).toHaveBeenCalledTimes(1);
        expect(pixelEffect.updateSpy).toHaveBeenCalledTimes(1);
        expect(displayEffect.updateSpy).toHaveBeenCalledTimes(1);
    });

    it('initializes display effects with the format of an hdr canvas', async () => {
        const r = new WebGPURenderer(
            createMockGPUDevice(),
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
            new Vector2i(640, 480),
            undefined,
            undefined,
            HDR_CANVAS_FORMAT,
        );

        await r.init();

        const effect = createStubEffect('display');

        r.addEffect(effect);

        expect(effect.initSpy.mock.calls[0]?.[1]).toBe('rgba16float');
    });
});

describe('destroy (BT-756)', () => {
    it('rejects every pending capture slot and releases the frame GPU resources', async () => {
        installMockNavigatorGPU();

        try {
            const renderer = new WebGPURenderer(
                createMockGPUDevice(),
                createMockGPUCanvasContext(),
                new Vector2i(4, 4),
            );

            expect(await renderer.init()).toBe(true);

            const captures = [
                renderer.captureFrame(),
                renderer.captureFrameAtDisplaySize(),
                renderer.captureFrameForShortcut(),
            ];
            const internals = renderer as unknown as { paletteBuffer: GPUBuffer | null };
            const paletteDestroy = vi.spyOn(internals.paletteBuffer as GPUBuffer, 'destroy');

            renderer.destroy();

            for (const capture of captures) {
                await expect(capture).rejects.toThrow('renderer was reset');
            }

            expect(paletteDestroy).toHaveBeenCalledOnce();
            expect(internals.paletteBuffer).toBeNull();
        } finally {
            uninstallMockNavigatorGPU();
        }
    });
});

describe('hdr palette boost', () => {
    /** Palette slot holding white in every test palette. */
    const WHITE_SLOT = 1;

    /** Red channel uploaded for a white slot at intensity 4. */
    const BOOSTED_WHITE = 1.8248;

    beforeAll(() => {
        installMockNavigatorGPU();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    afterAll(() => {
        uninstallMockNavigatorGPU();
    });

    /** Creates a 16-color palette whose white slot has the given intensity. */
    function makeWhitePalette(intensity: number): Palette {
        const palette = new Palette(16);

        palette.set(WHITE_SLOT, Color32.white);
        palette.setIntensity(WHITE_SLOT, intensity);

        return palette;
    }

    /**
     * Initializes a renderer with a boosted white slot and records what each palette upload wrote to that slot.
     *
     * @param canvasFormat - Format the canvas was configured with.
     * @returns The renderer, a one-frame helper, and the red channel of the white slot for every upload so far.
     */
    async function setUp(
        canvasFormat: GPUTextureFormat,
    ): Promise<{ renderer: WebGPURenderer; renderFrame: () => void; whites: number[] }> {
        const device = createMockGPUDevice();
        const whites: number[] = [];

        // The staging array is reused, so the value is read at upload time.
        vi.spyOn(device.queue, 'writeBuffer').mockImplementation((_buffer, _offset, data) => {
            if (data instanceof Float32Array && data.length === 256 * 4) {
                whites.push(data[WHITE_SLOT * 4] ?? Number.NaN);
            }
        });

        const renderer = new WebGPURenderer(
            device,
            createMockGPUCanvasContext(),
            new Vector2i(320, 240),
            undefined,
            undefined,
            undefined,
            canvasFormat,
        );

        expect(await renderer.init()).toBe(true);

        renderer.setPalette(makeWhitePalette(4));

        return {
            renderer,
            renderFrame: () => {
                renderer.beginFrame();
                renderer.endFrame(0);
            },
            whites,
        };
    }

    it('uploads boosted colors on an hdr screen', async () => {
        stubDynamicRange(true);

        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();

        expect(whites).toEqual([expect.closeTo(BOOSTED_WHITE, 4)]);
        expect(renderer.isHDRActive).toBe(true);
    });

    it('uploads authored colors on a standard screen', async () => {
        stubDynamicRange(false);

        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();

        expect(whites).toEqual([1]);
        expect(renderer.isHDRActive).toBe(false);
    });

    it('uploads again when the screen changes and the palette is clean', async () => {
        const screen = stubDynamicRange(false);
        const { renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();
        screen.change(true);
        renderFrame();
        renderFrame();

        expect(whites).toEqual([1, expect.closeTo(BOOSTED_WHITE, 4)]);

        screen.change(false);
        renderFrame();
        renderFrame();

        expect(whites).toEqual([1, expect.closeTo(BOOSTED_WHITE, 4), 1]);
    });

    it('never boosts on a standard canvas', async () => {
        const { matchMedia } = stubDynamicRange(true);
        const { renderer, renderFrame, whites } = await setUp('bgra8unorm');

        renderFrame();
        renderFrame();

        expect(whites).toEqual([1]);
        expect(matchMedia).not.toHaveBeenCalled();
        expect(renderer.isHDRActive).toBe(false);
    });

    it('leaves no glow after switching palettes', async () => {
        stubDynamicRange(true);

        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();
        renderer.setPalette(makeWhitePalette(1));
        renderFrame();

        expect(whites).toEqual([expect.closeTo(BOOSTED_WHITE, 4), 1]);
    });

    it('stops watching the screen on destroy', async () => {
        const screen = stubDynamicRange(true);
        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();
        renderer.destroy();
        screen.change(false);
        renderFrame();

        expect(screen.removeListener).toHaveBeenCalledOnce();
        expect(screen.removeListener.mock.calls).toEqual(screen.addListener.mock.calls);
        expect(whites).toHaveLength(1);
        expect(renderer.isHDRActive).toBe(false);
    });

    it('fills the new palette buffer and keeps one listener after a repeated init', async () => {
        const screen = stubDynamicRange(true);
        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();

        expect(await renderer.init()).toBe(true);

        renderFrame();

        expect(whites).toEqual([expect.closeTo(BOOSTED_WHITE, 4), expect.closeTo(BOOSTED_WHITE, 4)]);

        screen.change(false);

        expect(await renderer.init()).toBe(true);

        renderFrame();
        renderFrame();

        expect(whites.slice(2)).toEqual([1]);
        expect(screen.addListener).toHaveBeenCalledTimes(3);
        expect(screen.removeListener).toHaveBeenCalledTimes(2);
    });

    /** Every way to request a capture, by name; each has its own slot. */
    const CAPTURE_REQUESTS = [
        ['captureFrame', (renderer: WebGPURenderer) => renderer.captureFrame()],
        ['captureFrameAtDisplaySize', (renderer: WebGPURenderer) => renderer.captureFrameAtDisplaySize()],
        ['captureFrameForShortcut', (renderer: WebGPURenderer) => renderer.captureFrameForShortcut()],
    ] as const;

    /** Stubs the browser PNG encoder, so a capture settles. */
    function stubPNGEncoder(): void {
        vi.stubGlobal('ImageData', class {});
        vi.stubGlobal(
            'OffscreenCanvas',
            class {
                getContext(): { putImageData: () => void } {
                    return { putImageData: () => undefined };
                }

                convertToBlob(): Promise<Blob> {
                    return Promise.resolve(new Blob());
                }
            },
        );
    }

    it.each(CAPTURE_REQUESTS)(
        'uploads authored colors for the captured frame and boosts the next one: %s',
        async (_name, request) => {
            stubDynamicRange(true);
            stubPNGEncoder();

            const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

            renderFrame();

            const capture = request(renderer);

            expect(renderer.isHDRActive).toBe(true);

            renderFrame();

            expect(whites).toEqual([expect.closeTo(BOOSTED_WHITE, 4), 1]);

            renderFrame();
            renderFrame();

            expect(whites).toEqual([expect.closeTo(BOOSTED_WHITE, 4), 1, expect.closeTo(BOOSTED_WHITE, 4)]);
            await expect(capture).resolves.toBeInstanceOf(Blob);
        },
    );

    it('boosts again after a reset rejects a pending capture', async () => {
        stubDynamicRange(true);

        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();

        const capture = renderer.captureFrame();
        const rejection = expect(capture).rejects.toThrow('renderer was reset');

        expect(await renderer.init()).toBe(true);
        await rejection;

        renderFrame();

        expect(whites).toEqual([expect.closeTo(BOOSTED_WHITE, 4), expect.closeTo(BOOSTED_WHITE, 4)]);
    });

    it('does not upload again for a capture when nothing is boosted by the screen', async () => {
        stubDynamicRange(false);
        stubPNGEncoder();

        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);

        renderFrame();

        const capture = renderer.captureFrame();

        renderFrame();
        renderFrame();
        await capture;

        expect(whites).toEqual([1]);
    });

    it('keeps a capture authored when the frame it was meant for is skipped', async () => {
        stubDynamicRange(true);
        stubPNGEncoder();

        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const { renderer, renderFrame, whites } = await setUp(HDR_CANVAS_FORMAT);
        const { context } = renderer as unknown as { context: GPUCanvasContext };

        renderFrame();

        const capture = renderer.captureFrame();

        vi.spyOn(context, 'getCurrentTexture').mockReturnValueOnce(createMockGPUTexture(0, 0));
        renderFrame();

        expect(warnSpy).toHaveBeenCalledOnce();
        expect(whites).toHaveLength(1);

        warnSpy.mockRestore();
        renderFrame();
        renderFrame();
        await capture;

        expect(whites).toEqual([expect.closeTo(BOOSTED_WHITE, 4), 1, expect.closeTo(BOOSTED_WHITE, 4)]);
    });

    it('copies all three captures with half-float rows on an hdr canvas', async () => {
        stubDynamicRange(true);
        stubPNGEncoder();

        const { renderer, renderFrame } = await setUp(HDR_CANVAS_FORMAT);
        const { context, device } = renderer as unknown as { context: GPUCanvasContext; device: GPUDevice };
        const encoder = device.createCommandEncoder();
        const copy = vi.spyOn(encoder, 'copyTextureToBuffer');

        vi.spyOn(device, 'createCommandEncoder').mockReturnValue(encoder);
        vi.spyOn(context, 'getCurrentTexture').mockReturnValue({
            ...createMockGPUTexture(640, 480),
            format: HDR_CANVAS_FORMAT,
        });
        vi.spyOn(device, 'createTexture').mockImplementation((descriptor) => ({
            ...createMockGPUTexture(320, 240),
            format: descriptor.format,
        }));

        const captures = CAPTURE_REQUESTS.map(([, request]) => request(renderer));

        renderFrame();
        await Promise.all(captures);

        expect(copy.mock.calls.map(([, destination]) => destination.bytesPerRow)).toEqual([5120, 2560, 2560]);
    });
});
