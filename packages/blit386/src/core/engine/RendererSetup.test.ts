/**
 * Unit tests for `src/core/engine/RendererSetup.ts`, driven through `BTAPI`: how `isHDREnabled` reaches the canvas
 * configuration, and how the negotiated canvas format reaches the renderer's output passes.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeMockCanvas, makeMockDemo, resetSingleton } from '../../__test__/btapiFixtures';
import {
    createMockGPUCanvasContext,
    installMockNavigatorGPU,
    uninstallMockNavigatorGPU,
} from '../../__test__/webgpu-mock';
import { PaletteResolveUpscalePass } from '../../render/PaletteResolveUpscalePass';
import { Vector2i } from '../../utils/Vector2i';
import { BTAPI } from '../BTAPI';
import type { HardwareSettings, IBTDemo } from '../IBTDemo';
import { HDR_CANVAS_FORMAT } from '../WebGPUContext';

/** Formats the engine used for one boot: what it asked the canvas for, and what the renderer draws into. */
type BootFormats = { configured: GPUTextureFormat[]; rendered: GPUTextureFormat[] };

function makeDemo(settings: Partial<HardwareSettings>): IBTDemo {
    return {
        ...makeMockDemo(),
        configure: () => ({ isSplashEnabled: false, displaySize: new Vector2i(320, 240), ...settings }),
    };
}

/**
 * Boots the engine on a canvas whose context accepts or ignores extended tone mapping.
 *
 * @param settings - Settings the demo's `configure()` returns.
 * @param isHDRAccepted - Whether the context reports the configuration it was given.
 * @returns The canvas formats seen during the boot.
 */
async function boot(settings: Partial<HardwareSettings>, isHDRAccepted: boolean): Promise<BootFormats> {
    const configure = vi.fn<GPUCanvasContext['configure']>();
    const canvas = makeMockCanvas();
    const context = {
        ...createMockGPUCanvasContext(canvas),
        configure,
        getConfiguration: () => (isHDRAccepted ? configure.mock.lastCall?.[0] : {}),
    };
    const initPass = vi.spyOn(PaletteResolveUpscalePass.prototype, 'init');

    Object.assign(canvas, { getContext: () => context });

    expect(await BTAPI.instance.init(makeDemo(settings), canvas)).toBe(true);
    expect(BTAPI.instance.getActiveBackend()).toBe('webgpu');

    return {
        configured: configure.mock.calls.map(([config]) => config.format),
        rendered: initPass.mock.calls.map(([, format]) => format),
    };
}

describe('RendererSetup hdr canvas', () => {
    beforeEach(() => {
        resetSingleton();
        vi.stubGlobal('requestAnimationFrame', vi.fn());
        vi.stubGlobal('cancelAnimationFrame', vi.fn());
        installMockNavigatorGPU();
    });

    afterEach(() => {
        resetSingleton();
        uninstallMockNavigatorGPU();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('renders into the half-float canvas the browser accepted', async () => {
        expect(await boot({ isHDREnabled: true }, true)).toEqual({
            configured: [HDR_CANVAS_FORMAT],
            rendered: [HDR_CANVAS_FORMAT],
        });
    });

    it('renders into the standard canvas on webgpu when the browser refuses hdr', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);

        expect(await boot({ isHDREnabled: true }, false)).toEqual({
            configured: [HDR_CANVAS_FORMAT, 'bgra8unorm'],
            rendered: ['bgra8unorm'],
        });
    });

    it('never asks for an hdr canvas when isHDREnabled is omitted', async () => {
        expect(await boot({}, true)).toEqual({ configured: ['bgra8unorm'], rendered: ['bgra8unorm'] });
    });
});
