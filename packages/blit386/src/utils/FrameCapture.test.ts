/**
 * Unit tests for {@link FrameCapture} and its supporting pixel helpers.
 *
 * Covers row-alignment math, BGRA-to-RGBA swizzling, pending-capture state
 * management, texture-to-buffer copy encoding, and PNG conversion using stubbed
 * browser-only APIs such as `ImageData` and `OffscreenCanvas`.
 */

import { PNG } from 'pngjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createMockGPUDevice, createMockGPUTexture } from '../__test__/webgpu-mock';
import { HDR_CANVAS_FORMAT } from '../core/WebGPUContext';
import {
    alignedBytesPerRow,
    downloadBlob,
    FrameCapture,
    halfFloatBufferToPNG,
    pixelBufferToPNG,
    swizzleBGRAtoRGBA,
    toStraightAlpha,
} from './FrameCapture';
import { defaultFrameCaptureFilename } from './FrameCaptureShortcut';

/**
 * Installs browser-only globals (ImageData, OffscreenCanvas) that don't exist in Node.js.
 * Call in beforeEach for tests that exercise the full capture-to-PNG flow.
 */
function installBrowserMocks(): void {
    const mockBlob = new Blob(['png-data'], { type: 'image/png' });

    // Use classes so they work with `new`.
    vi.stubGlobal(
        'ImageData',
        class MockImageData {
            data: Uint8ClampedArray;
            width: number;
            height: number;
            constructor(data: Uint8ClampedArray, width: number, height: number) {
                this.data = data;
                this.width = width;
                this.height = height;
            }
        },
    );

    vi.stubGlobal(
        'OffscreenCanvas',
        class MockOffscreenCanvas {
            getContext(): { putImageData: ReturnType<typeof vi.fn> } {
                return { putImageData: vi.fn() };
            }

            async convertToBlob(): Promise<Blob> {
                return mockBlob;
            }
        },
    );
}

describe('alignedBytesPerRow', () => {
    it('should return 256 for widths up to 64 pixels', () => {
        // 64 * 4 = 256, which is already aligned.
        expect(alignedBytesPerRow(1)).toBe(256);
        expect(alignedBytesPerRow(32)).toBe(256);
        expect(alignedBytesPerRow(64)).toBe(256);
    });

    it('should round up to next 256 boundary', () => {
        // 65 * 4 = 260 -> next 256 multiple = 512
        expect(alignedBytesPerRow(65)).toBe(512);
        // 128 * 4 = 512 -> already aligned
        expect(alignedBytesPerRow(128)).toBe(512);
        // 320 * 4 = 1280 -> next 256 multiple = 1280 (already aligned)
        expect(alignedBytesPerRow(320)).toBe(1280);
    });

    it('should handle typical retro resolutions', () => {
        // 160 * 4 = 640 -> next 256 = 768
        expect(alignedBytesPerRow(160)).toBe(768);
        // 240 * 4 = 960 -> next 256 = 1024
        expect(alignedBytesPerRow(240)).toBe(1024);
        // 256 * 4 = 1024 -> already aligned
        expect(alignedBytesPerRow(256)).toBe(1024);
    });
});

describe('swizzleBGRAtoRGBA', () => {
    it('should swap B and R channels', () => {
        // BGRA: B=10, G=20, R=30, A=40
        const data = new Uint8ClampedArray([10, 20, 30, 40]);

        swizzleBGRAtoRGBA(data);

        // RGBA: R=30, G=20, B=10, A=40
        expect(data[0]).toBe(30);
        expect(data[1]).toBe(20);
        expect(data[2]).toBe(10);
        expect(data[3]).toBe(40);
    });

    it('should handle multiple pixels', () => {
        const data = new Uint8ClampedArray([
            255,
            0,
            0,
            255, // Pixel 1: BGRA (blue)
            0,
            255,
            0,
            255, // Pixel 2: BGRA (green)
        ]);

        swizzleBGRAtoRGBA(data);

        // Pixel 1: RGBA (blue channel stays, red channel swapped)
        expect(data[0]).toBe(0); // R (was B=255, now R from position 2)
        expect(data[2]).toBe(255); // B (was R=0, now B from position 0)

        // Pixel 2: green channel unchanged
        expect(data[4]).toBe(0);
        expect(data[5]).toBe(255);
        expect(data[6]).toBe(0);
    });

    it('should handle an empty array', () => {
        const data = new Uint8ClampedArray([]);

        swizzleBGRAtoRGBA(data);

        expect(data.length).toBe(0);
    });
});

describe('downloadBlob', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('creates an object URL, clicks a synthetic anchor, and revokes the URL', () => {
        const blob = new Blob(['png-data'], { type: 'image/png' });
        const mockUrl = 'blob:mock-url';
        const createObjectURL = vi.fn().mockReturnValue(mockUrl);
        const revokeObjectURL = vi.fn();

        vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

        const mockAnchor = { href: '', download: '', click: vi.fn() };
        const createElement = vi.fn().mockReturnValue(mockAnchor);

        vi.stubGlobal('document', { createElement });

        // Filenames come from callers such as `BT.downloadFrame` (a caller-chosen
        // name) or the Shift+F9 shortcut's `defaultFrameCaptureFilename` (a
        // timestamped one) - downloadBlob itself is filename-agnostic, so exercise
        // it with the timestamped shape to match how the Shift+F9 path actually calls it.
        const filename = defaultFrameCaptureFilename(new Date(2026, 8, 18, 7, 19, 33));

        downloadBlob(blob, filename);

        expect(createObjectURL).toHaveBeenCalledWith(blob);
        expect(createElement).toHaveBeenCalledWith('a');
        expect(mockAnchor.href).toBe(mockUrl);
        expect(mockAnchor.download).toBe('blit386-capture-2026-09-18-07-19-33.png');
        expect(mockAnchor.click).toHaveBeenCalledOnce();
        expect(revokeObjectURL).toHaveBeenCalledWith(mockUrl);
    });
});

describe('FrameCapture', () => {
    beforeEach(() => {
        installBrowserMocks();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should start with no pending capture', () => {
        const capture = new FrameCapture();

        expect(capture.hasPending()).toBe(false);
    });

    it('should set a pending flag after request', () => {
        const capture = new FrameCapture();

        // Don't await - just queue the request.
        void capture.request();

        expect(capture.hasPending()).toBe(true);
    });

    it('should reject the previous capture when a new one is requested', async () => {
        const capture = new FrameCapture();

        const firstCapture = capture.request();

        void capture.request();

        await expect(firstCapture).rejects.toThrow('superseded');
    });

    it('reject() settles the pending capture with the given error and clears the slot', async () => {
        const capture = new FrameCapture();
        const pending = capture.request();

        capture.reject(new Error('renderer went away'));

        await expect(pending).rejects.toThrow('renderer went away');
        expect(capture.hasPending()).toBe(false);
    });

    it('reject() is a no-op without a pending capture', () => {
        const capture = new FrameCapture();

        expect(() => capture.reject(new Error('nothing pending'))).not.toThrow();
        expect(capture.hasPending()).toBe(false);
    });

    it('should clear the pending flag after resolve', async () => {
        const capture = new FrameCapture();

        void capture.request();

        expect(capture.hasPending()).toBe(true);

        const device = createMockGPUDevice();
        const texture = createMockGPUTexture(4, 4);
        const encoder = device.createCommandEncoder();

        // Add copyTextureToBuffer to mock encoder.
        (encoder as unknown as Record<string, unknown>).copyTextureToBuffer = vi.fn();

        capture.executeInEncoder(device, texture, encoder as unknown as GPUCommandEncoder);

        await capture.resolve(device);

        expect(capture.hasPending()).toBe(false);
    });

    it('should call copyTextureToBuffer in executeInEncoder', () => {
        const capture = new FrameCapture();

        void capture.request();

        const device = createMockGPUDevice();
        const texture = createMockGPUTexture(320, 240);
        const copyFn = vi.fn();
        const encoder = {
            ...device.createCommandEncoder(),
            copyTextureToBuffer: copyFn,
        } as unknown as GPUCommandEncoder;

        capture.executeInEncoder(device, texture, encoder);

        expect(copyFn).toHaveBeenCalledOnce();

        // Verify the buffer destination has aligned bytesPerRow.
        const destArg = copyFn.mock.calls[0]?.[1] as { bytesPerRow: number };

        expect(destArg.bytesPerRow).toBe(alignedBytesPerRow(320));
    });

    it('reserves eight bytes per half-float pixel before applying row alignment', () => {
        const capture = new FrameCapture();
        const device = createMockGPUDevice();
        const createBuffer = vi.spyOn(device, 'createBuffer');
        const texture: GPUTexture = { ...createMockGPUTexture(320, 180), format: HDR_CANVAS_FORMAT };
        const copyTextureToBuffer = vi.fn();
        const encoder = { ...device.createCommandEncoder(), copyTextureToBuffer };

        capture.executeInEncoder(device, texture, encoder);

        expect(copyTextureToBuffer.mock.calls[0]?.[1].bytesPerRow).toBe(2560);
        expect(createBuffer.mock.calls[0]?.[0].size).toBe(2560 * 180);
        expect(alignedBytesPerRow(321, HDR_CANVAS_FORMAT)).toBe(2816);
    });

    it('should resolve with a Blob on successful capture', async () => {
        const capture = new FrameCapture();
        const capturePromise = capture.request();

        const device = createMockGPUDevice();
        const texture = createMockGPUTexture(4, 4);
        const encoder = {
            ...device.createCommandEncoder(),
            copyTextureToBuffer: vi.fn(),
        } as unknown as GPUCommandEncoder;

        capture.executeInEncoder(device, texture, encoder);

        await capture.resolve(device);

        const result = await capturePromise;

        expect(result).toBeInstanceOf(Blob);
        expect(result.type).toBe('image/png');
    });

    it('should swizzle BGRA pixels to RGBA during resolve', async () => {
        const capture = new FrameCapture();
        const capturePromise = capture.request();

        const device = createMockGPUDevice();
        const bgraTexture = { ...createMockGPUTexture(4, 4), format: 'bgra8unorm' } as unknown as GPUTexture;

        // Prepare a buffer with known BGRA pixel data.
        const paddedBytesPerRow = alignedBytesPerRow(4);
        const bufferSize = paddedBytesPerRow * 4;
        const pixelBuffer = new ArrayBuffer(bufferSize);
        const view = new Uint8Array(pixelBuffer);

        // Fill first pixel of each row with BGRA = [10, 20, 30, 255].
        for (let y = 0; y < 4; y++) {
            const offset = y * paddedBytesPerRow;
            // eslint-disable-next-line security/detect-object-injection -- typed array indexed by loop counter
            view[offset] = 10; // B
            view[offset + 1] = 20; // G
            view[offset + 2] = 30; // R
            view[offset + 3] = 255; // A
        }

        // Override createBuffer to return a buffer with our pixel data.
        const originalCreateBuffer = device.createBuffer.bind(device);

        vi.spyOn(device, 'createBuffer').mockImplementation((desc: GPUBufferDescriptor) => {
            const buf = originalCreateBuffer(desc);

            (buf as unknown as Record<string, unknown>).getMappedRange = () => pixelBuffer;

            return buf;
        });

        const encoder = {
            ...device.createCommandEncoder(),
            copyTextureToBuffer: vi.fn(),
        } as unknown as GPUCommandEncoder;

        capture.executeInEncoder(device, bgraTexture, encoder);

        // Capture the pixel data passed to ImageData to verify swizzle.
        let capturedPixels: Uint8ClampedArray | null = null;

        vi.stubGlobal(
            'ImageData',
            class MockImageData {
                constructor(
                    public data: Uint8ClampedArray,
                    public width: number,
                    public height: number,
                ) {
                    capturedPixels = data;
                }
            },
        );

        vi.stubGlobal(
            'OffscreenCanvas',
            class MockOffscreenCanvas {
                getContext(): { putImageData: ReturnType<typeof vi.fn> } {
                    return { putImageData: vi.fn() };
                }

                async convertToBlob(): Promise<Blob> {
                    return new Blob(['png'], { type: 'image/png' });
                }
            },
        );

        await capture.resolve(device);
        await capturePromise;

        expect(capture.hasPending()).toBe(false);
        expect(capturedPixels).not.toBeNull();

        // After swizzle, first pixel of each row should be RGBA = [30, 20, 10, 255].
        if (capturedPixels === null) {
            throw new Error('capturedPixels should not be null');
        }

        const pixels = capturedPixels;

        for (let y = 0; y < 4; y++) {
            const offset = y * 4 * 4; // 4 pixels per row, 4 bytes per pixel (no padding in output)

            // eslint-disable-next-line security/detect-object-injection -- typed array indexed by loop counter
            expect(pixels[offset]).toBe(30); // R (was B=10, swapped with R=30)
            expect(pixels[offset + 1]).toBe(20); // G (unchanged)
            expect(pixels[offset + 2]).toBe(10); // B (was R=30, swapped with B=10)
            expect(pixels[offset + 3]).toBe(255); // A (unchanged)
        }

        vi.unstubAllGlobals();
    });

    it('should not throw when resolve is called without pending capture', async () => {
        const capture = new FrameCapture();
        const device = createMockGPUDevice();

        await expect(capture.resolve(device)).resolves.toBeUndefined();
    });
});

describe('pixelBufferToPNG decoded dimensions (regression)', () => {
    /**
     * Installs an `OffscreenCanvas` mock whose `convertToBlob()` actually encodes real PNG bytes
     * (via `pngjs`) from the `ImageData` it was given, instead of returning an opaque fake `Blob`.
     * Unlike {@link installBrowserMocks}, this lets a test decode the result and verify its real
     * encoded pixel dimensions - the whole point of this regression test (see BT-488): a mocked
     * fixed-content Blob can't catch a width/height mismatch introduced upstream.
     */
    function installRealPNGBrowserMocks(): void {
        vi.stubGlobal(
            'ImageData',
            class MockImageData {
                data: Uint8ClampedArray;
                width: number;
                height: number;
                constructor(data: Uint8ClampedArray, width: number, height: number) {
                    this.data = data;
                    this.width = width;
                    this.height = height;
                }
            },
        );

        vi.stubGlobal(
            'OffscreenCanvas',
            class MockOffscreenCanvas {
                private putData: { data: Uint8ClampedArray; width: number; height: number } | null = null;

                constructor(
                    public width: number,
                    public height: number,
                ) {}

                getContext(): { putImageData: (imageData: ImageData) => void } {
                    return {
                        putImageData: (imageData: ImageData) => {
                            this.putData = { data: imageData.data, width: imageData.width, height: imageData.height };
                        },
                    };
                }

                async convertToBlob(): Promise<Blob> {
                    if (!this.putData) {
                        throw new Error('putImageData was not called before convertToBlob');
                    }

                    const png = new PNG({ width: this.putData.width, height: this.putData.height });

                    png.data = Buffer.from(this.putData.data);

                    return new Blob([new Uint8Array(PNG.sync.write(png))], { type: 'image/png' });
                }
            },
        );
    }

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('clips boosted half floats, restores straight alpha before rounding, and skips row padding', async () => {
        installRealPNGBrowserMocks();

        const stride = alignedBytesPerRow(2, HDR_CANVAS_FORMAT);
        const buffer = new ArrayBuffer(2 * stride);

        // Binary16: opaque (4, 0.5, 0.25), transparent black, then half-alpha (0.25, 0.125, 0) and opaque white.
        new Uint16Array(buffer).set([0x4400, 0x3800, 0x3400, 0x3c00]);
        new Uint16Array(buffer, stride).set([0x3400, 0x3000, 0, 0x3800, 0x3c00, 0x3c00, 0x3c00, 0x3c00]);

        const blob = await halfFloatBufferToPNG(buffer, 2, 2, stride);
        const decoded = PNG.sync.read(Buffer.from(await blob.arrayBuffer()));

        expect(Array.from(decoded.data)).toEqual([255, 128, 64, 255, 0, 0, 0, 0, 128, 64, 0, 128, 255, 255, 255, 255]);
    });

    it('clamps half floats outside 0 to 1 instead of wrapping or darkening them', async () => {
        installRealPNGBrowserMocks();

        const stride = alignedBytesPerRow(2, HDR_CANVAS_FORMAT);
        const buffer = new ArrayBuffer(stride);

        // Binary16: (-1, +Infinity, NaN) opaque, then (0.5, -Infinity, smallest subnormal) with alpha 2.
        new Uint16Array(buffer).set([0xbc00, 0x7c00, 0x7e00, 0x3c00, 0x3800, 0xfc00, 0x0001, 0x4000]);

        const blob = await halfFloatBufferToPNG(buffer, 2, 1, stride);
        const decoded = PNG.sync.read(Buffer.from(await blob.arrayBuffer()));

        expect(Array.from(decoded.data)).toEqual([0, 255, 0, 255, 128, 0, 0, 255]);
    });

    it('reads a half-float texture back as half floats', async () => {
        installRealPNGBrowserMocks();

        const device = createMockGPUDevice();
        const texture: GPUTexture = { ...createMockGPUTexture(1, 1), format: HDR_CANVAS_FORMAT };
        const staging = device.createBuffer({ size: 256, usage: GPUBufferUsage.MAP_READ });
        const mapped = new ArrayBuffer(256);

        // Binary16: opaque (1, 0.5, 0.25).
        new Uint16Array(mapped).set([0x3c00, 0x3800, 0x3400, 0x3c00]);
        vi.spyOn(staging, 'getMappedRange').mockReturnValue(mapped);
        vi.spyOn(device, 'createBuffer').mockReturnValue(staging);

        const capture = new FrameCapture();
        const capturePromise = capture.request();

        capture.executeInEncoder(device, texture, device.createCommandEncoder());
        await capture.resolve(device);

        const decoded = PNG.sync.read(Buffer.from(await (await capturePromise).arrayBuffer()));

        expect(Array.from(decoded.data)).toEqual([255, 128, 64, 255]);
    });

    it('decodes a capture with its own layout when the next one is recorded during the GPU wait', async () => {
        installRealPNGBrowserMocks();

        const device = createMockGPUDevice();
        const encoder = device.createCommandEncoder();
        const staging = device.createBuffer({ size: 512, usage: GPUBufferUsage.MAP_READ });
        const mapped = new ArrayBuffer(512);

        // One 8-bit pixel per row, each row padded to 256 bytes.
        new Uint8Array(mapped).set([10, 20, 30, 255]);
        new Uint8Array(mapped, 256).set([40, 50, 60, 255]);
        vi.spyOn(staging, 'getMappedRange').mockReturnValue(mapped);
        vi.spyOn(device, 'createBuffer').mockReturnValueOnce(staging);

        const capture = new FrameCapture();
        const capturePromise = capture.request();

        capture.executeInEncoder(device, { ...createMockGPUTexture(1, 2), format: 'rgba8unorm' }, encoder);

        const readback = capture.resolve(device);

        // Another width, height, row padding, and format, like a capture right after a resize.
        void capture.request();
        capture.executeInEncoder(device, { ...createMockGPUTexture(65, 1), format: HDR_CANVAS_FORMAT }, encoder);
        await readback;

        const decoded = PNG.sync.read(Buffer.from(await (await capturePromise).arrayBuffer()));

        expect([decoded.width, decoded.height]).toEqual([1, 2]);
        expect(Array.from(decoded.data)).toEqual([10, 20, 30, 255, 40, 50, 60, 255]);
    });

    it('decodes to the exact width/height passed in, for a non-square retro resolution', async () => {
        installRealPNGBrowserMocks();

        const width = 320;
        const height = 240;

        // 320 * 4 = 1280, already a multiple of 256, so no row padding to strip here - this test
        // is about width/height correctness, not the padding logic covered elsewhere in this file.
        const paddedBytesPerRow = alignedBytesPerRow(width);
        const buffer = new ArrayBuffer(paddedBytesPerRow * height);
        const view = new Uint8Array(buffer);

        view.fill(128);

        const blob = await pixelBufferToPNG(buffer, width, height, paddedBytesPerRow, false);
        const decoded = PNG.sync.read(Buffer.from(await blob.arrayBuffer()));

        expect(decoded.width).toBe(width);
        expect(decoded.height).toBe(height);
    });

    it('decodes to the drawing-buffer size, not the logical display size, when they differ', async () => {
        installRealPNGBrowserMocks();

        // Mirrors BT-488: a captured frame must match outputSize (drawingBufferSize ?? displaySize),
        // here a 640x480 drawing buffer for a 320x240 logical display - not the logical size.
        const width = 640;
        const height = 480;
        const paddedBytesPerRow = alignedBytesPerRow(width);
        const buffer = new ArrayBuffer(paddedBytesPerRow * height);

        const blob = await pixelBufferToPNG(buffer, width, height, paddedBytesPerRow, false);
        const decoded = PNG.sync.read(Buffer.from(await blob.arrayBuffer()));

        expect(decoded.width).toBe(width);
        expect(decoded.height).toBe(height);
        expect(decoded.width).not.toBe(320);
        expect(decoded.height).not.toBe(240);
    });
});

describe('premultiplied readback (BT-756)', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('toStraightAlpha restores straight color and leaves opaque and transparent pixels alone', () => {
        // Half-alpha green as the premultiplied canvas stores it, then opaque red, then fully transparent.
        const data = new Uint8ClampedArray([0, 128, 0, 128, 255, 0, 0, 255, 0, 0, 0, 0]);

        toStraightAlpha(data);

        expect(Array.from(data)).toEqual([0, 255, 0, 128, 255, 0, 0, 255, 0, 0, 0, 0]);
    });

    it('pixelBufferToPNG writes straight alpha, like the software backend captures', async () => {
        let written: Uint8ClampedArray | null = null;

        vi.stubGlobal(
            'ImageData',
            class {
                constructor(public data: Uint8ClampedArray) {}
            },
        );
        vi.stubGlobal(
            'OffscreenCanvas',
            class {
                getContext(): { putImageData: (imageData: { data: Uint8ClampedArray }) => void } {
                    return {
                        putImageData: (imageData) => {
                            written = imageData.data;
                        },
                    };
                }

                convertToBlob(): Promise<Blob> {
                    return Promise.resolve(new Blob());
                }
            },
        );

        // One BGRA pixel: premultiplied half-alpha red (b, g, r, a).
        const buffer = new Uint8Array([0, 0, 128, 128]).buffer;

        await pixelBufferToPNG(buffer, 1, 1, 4, true);

        expect(Array.from(written ?? [])).toEqual([255, 0, 0, 128]);
    });
});
