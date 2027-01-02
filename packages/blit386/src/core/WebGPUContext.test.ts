/**
 * Unit tests for {@link initWebGPU}.
 *
 * Covers the WebGPU bootstrap path used during engine initialization:
 * - graceful failure when WebGPU support, adapters, devices, or canvas context
 *   creation are unavailable
 * - successful device/context initialization with mocked GPU objects
 * - canvas pixel sizing and optional CSS display sizing
 *
 * Browser GPU capabilities are simulated with the local WebGPU mock helpers so
 * the suite can validate setup logic deterministically.
 */

import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';

import {
    createMockGPUCanvasContext,
    createMockGPUDevice,
    installMockNavigatorGPU,
    uninstallMockNavigatorGPU,
} from '../__test__/webgpu-mock';
import { WEBGPU_ADAPTER_MESSAGE, WEBGPU_DEVICE_MESSAGE, webgpuDeviceLostError } from '../utils/errorMessages';
import { RenderDimensionLimitError } from '../utils/RenderLimits';
import { Vector2i } from '../utils/Vector2i';
import { HDR_CANVAS_FORMAT, initWebGPU } from './WebGPUContext';

function createMockCanvas(webgpuContext: unknown = createMockGPUCanvasContext()): HTMLCanvasElement {
    return {
        width: 0,
        height: 0,
        style: { width: '', height: '' },
        getContext: (type: string) => (type === 'webgpu' ? webgpuContext : null),
    } as unknown as HTMLCanvasElement;
}

describe('initWebGPU', () => {
    const displaySize = new Vector2i(320, 240);

    afterEach(() => {
        uninstallMockNavigatorGPU();
    });

    it('should return null when navigator.gpu is absent', async () => {
        // Use Object.defineProperty to install a navigator without .gpu - direct
        // property deletion throws in Node.js when navigator is null/non-writable.
        Object.defineProperty(globalThis, 'navigator', {
            value: { userAgent: 'test' },
            writable: true,
            configurable: true,
        });

        const canvas = createMockCanvas();
        const result = await initWebGPU(canvas, displaySize);

        expect(result).toBeNull();
    });

    it('should throw with WEBGPU_ADAPTER_MESSAGE when requestAdapter returns null', async () => {
        Object.defineProperty(globalThis, 'navigator', {
            value: {
                gpu: {
                    requestAdapter: async () => null,
                    getPreferredCanvasFormat: () => 'bgra8unorm' as GPUTextureFormat,
                },
                userAgent: 'test',
            },
            writable: true,
            configurable: true,
        });

        const canvas = createMockCanvas();

        await expect(initWebGPU(canvas, displaySize)).rejects.toThrow(WEBGPU_ADAPTER_MESSAGE);
    });

    it('warns instead of logging errors when WebGPU is unavailable, since the software renderer takes over', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const setNavigator = (value: unknown): void => {
            Object.defineProperty(globalThis, 'navigator', { value, writable: true, configurable: true });
        };

        try {
            setNavigator({ gpu: { requestAdapter: async () => null }, userAgent: 'test' });
            await expect(initWebGPU(createMockCanvas(), displaySize)).rejects.toThrow(WEBGPU_ADAPTER_MESSAGE);

            setNavigator({ userAgent: 'test' });
            await expect(initWebGPU(createMockCanvas(), displaySize)).resolves.toBeNull();

            setNavigator({
                gpu: {
                    requestAdapter: async () => ({
                        requestDevice: async () => {
                            throw new Error('GPU device error');
                        },
                    }),
                },
                userAgent: 'test',
            });
            await expect(initWebGPU(createMockCanvas(), displaySize)).rejects.toThrow(WEBGPU_DEVICE_MESSAGE);

            installMockNavigatorGPU();
            await expect(initWebGPU(createMockCanvas(null), displaySize)).resolves.toBeNull();

            expect(errorSpy).not.toHaveBeenCalled();
            expect(warnSpy).toHaveBeenCalledWith('[BT] Failed to get WebGPU adapter.');
            expect(warnSpy).toHaveBeenCalledWith("[BT] WebGPU isn't supported in this browser.");
            expect(warnSpy).toHaveBeenCalledWith('[BT] Failed to get WebGPU device:', expect.any(Error));
            expect(warnSpy).toHaveBeenCalledWith('[BT] Failed to get WebGPU context');
        } finally {
            errorSpy.mockRestore();
            warnSpy.mockRestore();
        }
    });

    it('should throw with WEBGPU_DEVICE_MESSAGE when requestDevice throws', async () => {
        Object.defineProperty(globalThis, 'navigator', {
            value: {
                gpu: {
                    requestAdapter: async () => ({
                        requestDevice: async () => {
                            throw new Error('GPU device error');
                        },
                    }),
                    getPreferredCanvasFormat: () => 'bgra8unorm' as GPUTextureFormat,
                },
                userAgent: 'test',
            },
            writable: true,
            configurable: true,
        });

        const canvas = createMockCanvas();

        await expect(initWebGPU(canvas, displaySize)).rejects.toThrow(WEBGPU_DEVICE_MESSAGE);
    });

    it('should return null when canvas.getContext returns null', async () => {
        installMockNavigatorGPU();

        const canvas = createMockCanvas(null);
        const result = await initWebGPU(canvas, displaySize);

        expect(result).toBeNull();
    });

    it('throws RenderDimensionLimitError when displaySize exceeds adapter texture limit', async () => {
        const requestDevice = vi.fn(async () => createMockGPUDevice());
        Object.defineProperty(globalThis, 'navigator', {
            value: {
                gpu: {
                    requestAdapter: async () => ({
                        requestDevice,
                        features: new Set(),
                        limits: { maxTextureDimension2D: 1024 } as GPUSupportedLimits,
                    }),
                    getPreferredCanvasFormat: () => 'bgra8unorm' as GPUTextureFormat,
                },
                userAgent: 'test',
            },
            writable: true,
            configurable: true,
        });

        const canvas = createMockCanvas();

        await expect(initWebGPU(canvas, new Vector2i(2048, 1024))).rejects.toBeInstanceOf(RenderDimensionLimitError);
        expect(requestDevice).not.toHaveBeenCalled();
        expect(canvas.width).toBe(0);
        expect(canvas.height).toBe(0);
    });

    it('throws RenderDimensionLimitError when drawingBufferSize exceeds device texture limit', async () => {
        const requestDevice = vi.fn(async () => ({
            ...createMockGPUDevice(),
            limits: { maxTextureDimension2D: 512 } as GPUSupportedLimits,
        }));
        Object.defineProperty(globalThis, 'navigator', {
            value: {
                gpu: {
                    requestAdapter: async () => ({
                        requestDevice,
                        features: new Set(),
                        limits: { maxTextureDimension2D: 2048 } as GPUSupportedLimits,
                    }),
                    getPreferredCanvasFormat: () => 'bgra8unorm' as GPUTextureFormat,
                },
                userAgent: 'test',
            },
            writable: true,
            configurable: true,
        });

        const canvas = createMockCanvas();
        const displaySize = new Vector2i(320, 240);
        const drawingBufferSize = new Vector2i(1024, 768);

        await expect(initWebGPU(canvas, displaySize, drawingBufferSize)).rejects.toBeInstanceOf(
            RenderDimensionLimitError,
        );
        expect(canvas.width).toBe(0);
        expect(canvas.height).toBe(0);
    });

    it('succeeds when dimensions are exactly at the adapter texture limit', async () => {
        Object.defineProperty(globalThis, 'navigator', {
            value: {
                gpu: {
                    requestAdapter: async () => ({
                        requestDevice: async () => createMockGPUDevice(),
                        features: new Set(),
                        limits: { maxTextureDimension2D: 1024 } as GPUSupportedLimits,
                    }),
                    getPreferredCanvasFormat: () => 'bgra8unorm' as GPUTextureFormat,
                },
                userAgent: 'test',
            },
            writable: true,
            configurable: true,
        });

        const canvas = createMockCanvas();
        const size = new Vector2i(1024, 1024);

        const result = await initWebGPU(canvas, size);

        expect(result).not.toBeNull();
        expect(canvas.width).toBe(1024);
        expect(canvas.height).toBe(1024);
    });

    it('should return device and context on success', async () => {
        installMockNavigatorGPU();

        const canvas = createMockCanvas();

        const result = await initWebGPU(canvas, displaySize);

        expect(result).not.toBeNull();
        expect(result?.device).toBeDefined();
        expect(result?.context).toBeDefined();
    });

    it('should set canvas resolution from displaySize', async () => {
        installMockNavigatorGPU();

        const canvas = createMockCanvas();

        await initWebGPU(canvas, displaySize);

        expect(canvas.width).toBe(320);
        expect(canvas.height).toBe(240);
    });

    it('should set drawing-buffer size from drawingBufferSize when provided', async () => {
        installMockNavigatorGPU();

        const canvas = createMockCanvas();
        const drawingBufferSize = new Vector2i(640, 480);

        await initWebGPU(canvas, displaySize, drawingBufferSize);

        expect(canvas.width).toBe(640);
        expect(canvas.height).toBe(480);
    });

    it('should configure the canvas context with COPY_SRC usage so captureFrame can read back the swap-chain texture', async () => {
        installMockNavigatorGPU();

        const configure = vi.fn();
        const gpuContext = { ...createMockGPUCanvasContext(), configure };
        const canvas = createMockCanvas(gpuContext);

        await initWebGPU(canvas, displaySize);

        expect(configure).toHaveBeenCalledWith(
            expect.objectContaining({
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
            }),
        );
    });

    describe('device cleanup on failed init (BT-728)', () => {
        function installNavigatorWithDevice(device: GPUDevice): void {
            Object.defineProperty(globalThis, 'navigator', {
                value: {
                    gpu: {
                        requestAdapter: async () => ({
                            requestDevice: async () => device,
                            features: new Set(),
                            limits: { maxTextureDimension2D: 2048 } as GPUSupportedLimits,
                        }),
                        getPreferredCanvasFormat: () => 'bgra8unorm' as GPUTextureFormat,
                    },
                    userAgent: 'test',
                },
                writable: true,
                configurable: true,
            });
        }

        it('destroys the device when the device texture limit check fails', async () => {
            const destroy = vi.fn();
            const device = {
                ...createMockGPUDevice(),
                limits: { maxTextureDimension2D: 512 } as GPUSupportedLimits,
                destroy,
            } as GPUDevice;

            installNavigatorWithDevice(device);

            await expect(initWebGPU(createMockCanvas(), displaySize, new Vector2i(1024, 768))).rejects.toBeInstanceOf(
                RenderDimensionLimitError,
            );
            expect(destroy).toHaveBeenCalledTimes(1);
        });

        it('destroys the device when canvas.getContext returns null', async () => {
            const destroy = vi.fn();
            const device = { ...createMockGPUDevice(), destroy } as GPUDevice;

            installNavigatorWithDevice(device);

            expect(await initWebGPU(createMockCanvas(null), displaySize)).toBeNull();
            expect(destroy).toHaveBeenCalledTimes(1);
        });

        it('destroys the device and rethrows when configuring the canvas context throws', async () => {
            const destroy = vi.fn();
            const device = { ...createMockGPUDevice(), destroy } as GPUDevice;
            const failure = new Error('configure failed');
            const gpuContext = {
                ...createMockGPUCanvasContext(),
                configure: () => {
                    throw failure;
                },
            };

            installNavigatorWithDevice(device);

            await expect(initWebGPU(createMockCanvas(gpuContext), displaySize)).rejects.toBe(failure);
            expect(destroy).toHaveBeenCalledTimes(1);
        });
    });

    describe('hdr canvas', () => {
        const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC;

        function createSpiedContext(overrides: Partial<GPUCanvasContext> = {}): {
            context: GPUCanvasContext;
            configure: ReturnType<typeof vi.fn<GPUCanvasContext['configure']>>;
        } {
            const configure = vi.fn<GPUCanvasContext['configure']>();

            return { context: { ...createMockGPUCanvasContext(), configure, ...overrides }, configure };
        }

        beforeEach(() => {
            installMockNavigatorGPU();
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('keeps the standard canvas when hdr is not enabled', async () => {
            const { context, configure } = createSpiedContext();
            const result = await initWebGPU(createMockCanvas(context), displaySize);

            expect(configure).toHaveBeenCalledTimes(1);
            expect(configure.mock.calls[0]?.[0]).toStrictEqual({
                device: result?.device,
                format: 'bgra8unorm',
                alphaMode: 'premultiplied',
                usage,
            });
            expect(result?.canvasFormat).toBe('bgra8unorm');
        });

        it('uses an extended half-float canvas when the browser accepts it', async () => {
            const { context, configure } = createSpiedContext({
                getConfiguration: () => (configure.mock.lastCall?.[0] ?? null) as GPUCanvasConfigurationOut | null,
            });
            const result = await initWebGPU(createMockCanvas(context), displaySize, undefined, true);

            expect(configure).toHaveBeenCalledTimes(1);
            expect(configure.mock.calls[0]?.[0]).toStrictEqual({
                device: result?.device,
                format: 'rgba16float',
                toneMapping: { mode: 'extended' },
                alphaMode: 'opaque',
                usage,
            });
            expect(result?.canvasFormat).toBe(HDR_CANVAS_FORMAT);
        });

        it.each([
            ['the browser ignores tone mapping', { getConfiguration: () => ({}) as GPUCanvasConfigurationOut }],
            [
                'the browser reads back standard tone mapping',
                { getConfiguration: () => ({ toneMapping: { mode: 'standard' } }) as GPUCanvasConfigurationOut },
            ],
            ['getConfiguration is missing', {}],
        ])('returns to the standard format when %s', async (_reason, overrides) => {
            const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
            const { context, configure } = createSpiedContext(overrides);
            const result = await initWebGPU(createMockCanvas(context), displaySize, undefined, true);

            expect(configure).toHaveBeenCalledTimes(2);
            expect(configure.mock.calls[1]?.[0]).toStrictEqual({
                device: result?.device,
                format: 'bgra8unorm',
                alphaMode: 'opaque',
                usage,
            });
            expect(result?.canvasFormat).toBe('bgra8unorm');
            expect(warnSpy).toHaveBeenCalledOnce();
            expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('HDR'));
        });

        it('returns to the standard format when the hdr configuration throws', async () => {
            const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
            const destroy = vi.fn();
            const device = { ...createMockGPUDevice(), destroy } as GPUDevice;
            const failure = new TypeError('unsupported format');
            const { context, configure } = createSpiedContext();

            vi.spyOn(navigator.gpu, 'requestAdapter').mockResolvedValue({
                requestDevice: async () => device,
            } as GPUAdapter);

            configure.mockImplementationOnce(() => {
                throw failure;
            });

            const result = await initWebGPU(createMockCanvas(context), displaySize, undefined, true);

            expect(configure).toHaveBeenCalledTimes(2);
            expect(configure.mock.calls[1]?.[0]).toStrictEqual({
                device,
                format: 'bgra8unorm',
                alphaMode: 'opaque',
                usage,
            });
            expect(result?.canvasFormat).toBe('bgra8unorm');
            expect(destroy).not.toHaveBeenCalled();
            expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('HDR'), failure);
        });

        it('destroys the device and rethrows when the standard configuration throws after hdr is refused', async () => {
            vi.spyOn(console, 'warn').mockImplementation(() => undefined);

            const destroy = vi.fn();
            const failure = new Error('configure failed');
            const { context, configure } = createSpiedContext();

            vi.spyOn(navigator.gpu, 'requestAdapter').mockResolvedValue({
                requestDevice: async () => ({ ...createMockGPUDevice(), destroy }) as GPUDevice,
            } as GPUAdapter);

            configure.mockImplementation(({ format }) => {
                if (format !== HDR_CANVAS_FORMAT) {
                    throw failure;
                }
            });

            await expect(initWebGPU(createMockCanvas(context), displaySize, undefined, true)).rejects.toBe(failure);
            expect(destroy).toHaveBeenCalledTimes(1);
        });
    });

    describe('device loss (BT-759)', () => {
        async function initWithLostInfo(info: Partial<GPUDeviceLostInfo>): Promise<MockInstance> {
            const device = { ...createMockGPUDevice(), lost: Promise.resolve(info) } as GPUDevice;

            Object.defineProperty(globalThis, 'navigator', {
                value: {
                    gpu: {
                        requestAdapter: async () => ({ requestDevice: async () => device, features: new Set() }),
                        getPreferredCanvasFormat: () => 'bgra8unorm' as GPUTextureFormat,
                    },
                    userAgent: 'test',
                },
                writable: true,
                configurable: true,
            });

            const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

            await initWebGPU(createMockCanvas(), displaySize);
            await device.lost;
            await Promise.resolve();

            return errorSpy;
        }

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('logs one clear error when the device is lost', async () => {
            const errorSpy = await initWithLostInfo({ reason: 'unknown', message: 'GPU process exited' });

            expect(errorSpy).toHaveBeenCalledTimes(1);
            expect(errorSpy).toHaveBeenCalledWith(`[BT] ${webgpuDeviceLostError('GPU process exited')}`);
        });

        it("stays silent when the engine destroyed the device itself (reason 'destroyed')", async () => {
            const errorSpy = await initWithLostInfo({ reason: 'destroyed', message: '' });

            expect(errorSpy).not.toHaveBeenCalled();
        });
    });
});
