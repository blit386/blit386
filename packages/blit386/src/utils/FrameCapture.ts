/**
 * Utilities for capturing a rendered WebGPU frame as a PNG blob.
 *
 * The module handles row alignment, optional BGRA swizzling, half-float decoding, straight-alpha
 * conversion, GPU readback, and browser-side PNG encoding.
 */

import { HDR_CANVAS_FORMAT } from '../core/WebGPUContext';

/** WebGPU row alignment requirement (bytes per row must be a multiple of 256). */
const BYTES_PER_ROW_ALIGNMENT = 256;

/** Bytes per pixel for 8-bit RGBA/BGRA pixel data. */
const BYTES_PER_PIXEL = 4;

/** Bytes per pixel for an {@link HDR_CANVAS_FORMAT} texture: four half-float channels. */
const HALF_FLOAT_BYTES_PER_PIXEL = 4 * Uint16Array.BYTES_PER_ELEMENT;

/** Promise resolve callback for a pending frame capture. */
type Resolve = (blob: Blob) => void;

/** Promise reject callback for a pending frame capture. */
type Reject = (reason: Error) => void;

/**
 * Which resolution `BT.captureFrame()` / `BT.downloadFrame()` capture at: `'output'`
 * matches `BT.outputSize` (`drawingBufferSize ?? displaySize`, including display-tier
 * post-process effects); `'display'` matches logical `BT.displaySize`, resolved straight
 * from the palette-indexed scene buffer without the upscale or display-tier effects.
 *
 * @since 1.7.1
 */
export type FrameCaptureSize = 'output' | 'display';

/**
 * Options for `BT.captureFrame()` and `BT.downloadFrame()`.
 *
 * @since 1.7.1
 */
export interface FrameCaptureOptions {
    /** Capture resolution; defaults to `'output'`. See {@link FrameCaptureSize}. */
    size?: FrameCaptureSize;
}

/**
 * Calculates the WebGPU-aligned byte size per row for a given image width.
 *
 * @param width - Image width in pixels.
 * @param format - Format of the texture being copied; omitted means an 8-bit one.
 * @returns Byte count per row, padded to the GPU alignment boundary.
 */
export function alignedBytesPerRow(width: number, format?: GPUTextureFormat): number {
    const unaligned = width * (format === HDR_CANVAS_FORMAT ? HALF_FLOAT_BYTES_PER_PIXEL : BYTES_PER_PIXEL);

    return Math.ceil(unaligned / BYTES_PER_ROW_ALIGNMENT) * BYTES_PER_ROW_ALIGNMENT;
}

/**
 * Swaps blue and red channels in a BGRA pixel array to produce RGBA (in place).
 *
 * @param data - Pixel array in BGRA order (4 bytes per pixel).
 */
export function swizzleBGRAtoRGBA(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += BYTES_PER_PIXEL) {
        // eslint-disable-next-line security/detect-object-injection -- typed array indexed by loop counter
        const b = data[i] ?? 0;

        // eslint-disable-next-line security/detect-object-injection -- typed array indexed by loop counter
        data[i] = data[i + 2] ?? 0;
        data[i + 2] = b;
    }
}

/**
 * Converts premultiplied RGBA to straight RGBA in place. The resolve pass writes premultiplied colors
 * whatever the canvas `alphaMode` is, so every readback holds `rgb * a`, while `ImageData` expects
 * straight alpha. Opaque and fully transparent pixels are left as they are.
 *
 * @param data - Pixel array in RGBA order (4 bytes per pixel), premultiplied.
 */
export function toStraightAlpha(data: Uint8ClampedArray): void {
    for (let i = 0; i < data.length; i += BYTES_PER_PIXEL) {
        const alpha = data[i + 3] ?? 0;

        if (alpha === 0 || alpha === 255) {
            continue;
        }

        const scale = 255 / alpha;

        // Uint8ClampedArray rounds and clamps on assignment.
        // eslint-disable-next-line security/detect-object-injection -- typed array indexed by loop counter
        data[i] = (data[i] ?? 0) * scale;
        data[i + 1] = (data[i + 1] ?? 0) * scale;
        data[i + 2] = (data[i + 2] ?? 0) * scale;
    }
}

/**
 * Converts a raw pixel buffer into a PNG image Blob.
 *
 * @param buffer - Raw premultiplied pixel data (potentially padded and in BGRA order).
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 * @param paddedBytesPerRow - Bytes per row including GPU alignment padding.
 * @param isBGRA - Whether the pixel data needs BGRA-to-RGBA swizzling.
 * @returns PNG-encoded Blob.
 * @throws Error when an `OffscreenCanvas` 2D context cannot be created.
 */
export async function pixelBufferToPNG(
    buffer: ArrayBuffer,
    width: number,
    height: number,
    paddedBytesPerRow: number,
    isBGRA: boolean,
): Promise<Blob> {
    const actualBytesPerRow = width * BYTES_PER_PIXEL;
    const pixels = new Uint8ClampedArray(width * height * BYTES_PER_PIXEL);
    const source = new Uint8Array(buffer);

    // Copy rows, stripping any padding bytes.
    for (let y = 0; y < height; y++) {
        const srcOffset = y * paddedBytesPerRow;
        const dstOffset = y * actualBytesPerRow;

        pixels.set(source.subarray(srcOffset, srcOffset + actualBytesPerRow), dstOffset);
    }

    if (isBGRA) {
        swizzleBGRAtoRGBA(pixels);
    }

    toStraightAlpha(pixels);

    return await encodePNG(pixels, width, height);
}

/**
 * Converts a raw half-float pixel buffer, read back from an {@link HDR_CANVAS_FORMAT} texture, into a PNG image Blob.
 * Straight alpha is restored before rounding to 8 bits, and values outside 0 to 1 are clamped.
 *
 * @param buffer - Raw premultiplied RGBA half-float data (potentially padded).
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 * @param paddedBytesPerRow - Bytes per row including GPU alignment padding.
 * @returns PNG-encoded Blob.
 * @throws Error when an `OffscreenCanvas` 2D context cannot be created.
 */
export async function halfFloatBufferToPNG(
    buffer: ArrayBuffer,
    width: number,
    height: number,
    paddedBytesPerRow: number,
): Promise<Blob> {
    const pixels = new Uint8ClampedArray(width * height * BYTES_PER_PIXEL);

    unpackHalfFloats(buffer, width, height, paddedBytesPerRow, pixels);

    return await encodePNG(pixels, width, height);
}

/**
 * Triggers a browser download of `blob` under `filename`, via a temporary object URL
 * and a synthetic anchor click. Shared by `BT.downloadFrame` and the engine's
 * Shift+F9 frame-capture shortcut so both trigger a download the same way.
 *
 * @param blob - File contents to download.
 * @param filename - Target download filename.
 */
export function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
}

/**
 * Writes an in-flight PNG capture to the OS clipboard, for `BT`'s bare-F9 dev-mode
 * frame-copy shortcut. Takes the still-pending `Promise<Blob>` rather than an
 * already-resolved `Blob` - passing an unresolved promise into `ClipboardItem` is the
 * Safari-safe pattern for a deferred clipboard write, and it also keeps the call to
 * `navigator.clipboard.write()` itself synchronous relative to the caller, which some
 * browsers require to treat the write as still tied to the triggering user gesture.
 *
 * @param capturePromise - In-flight PNG capture (not yet resolved).
 * @param mimeType - MIME type key for the `ClipboardItem` payload; defaults to `image/png`.
 * @returns Resolves once the clipboard write completes; rejects on denial or API failure.
 */
export function writeBlobToClipboard(capturePromise: Promise<Blob>, mimeType = 'image/png'): Promise<void> {
    const item = new ClipboardItem({ [mimeType]: capturePromise });

    return navigator.clipboard.write([item]);
}

/**
 * Manages single-frame capture from the WebGPU rendering pipeline.
 *
 * A capture request is queued via {@link request}, executed during the
 * next render pass via {@link executeInEncoder}, and resolved
 * asynchronously in {@link resolve}.
 */
export class FrameCapture {
    /** Resolve callback for the pending capture. */
    private pendingResolve: Resolve | null = null;

    /** Reject callback for the pending capture. */
    private pendingReject: Reject | null = null;

    /** Staging buffer for GPU-to-CPU readback. */
    private stagingBuffer: GPUBuffer | null = null;

    /** Width of the captured frame. */
    private width = 0;

    /** Height of the captured frame. */
    private height = 0;

    /** Padded bytes per row used in the staging buffer. */
    private paddedBytesPerRow = 0;

    /** Format of the texture the staging buffer was copied from. */
    private format: GPUTextureFormat = 'rgba8unorm';

    /**
     * Returns true if a capture is queued and waiting for the next frame.
     *
     * @returns True if a capture request is pending.
     */
    hasPending(): boolean {
        return this.pendingResolve !== null;
    }

    /**
     * Queues capture of the next submitted frame.
     * If another request is already pending, that earlier request is rejected.
     *
     * @returns Promise resolving to the captured PNG Blob.
     */
    request(): Promise<Blob> {
        if (this.pendingResolve) {
            this.pendingReject?.(new Error('[FrameCapture] Capture superseded by a new request'));

            this.cleanup();
        }

        return new Promise<Blob>((resolve, reject) => {
            this.pendingResolve = resolve;
            this.pendingReject = reject;
        });
    }

    /**
     * Rejects the pending capture, if any, and clears the pending state. Used when the
     * renderer can no longer service the request (teardown, device loss).
     *
     * @param reason - Error the pending promise rejects with.
     */
    reject(reason: Error): void {
        this.pendingReject?.(reason);
        this.cleanup();
    }

    /**
     * Records the texture-to-buffer copy needed for a pending frame capture.
     * Call only when {@link hasPending} is true, after the render pass ends but
     * before submitting the command buffer.
     *
     * @param device - WebGPU device for buffer creation.
     * @param texture - The rendered canvas texture to capture.
     * @param commandEncoder - Active command encoder to add the copy command to.
     */
    executeInEncoder(device: GPUDevice, texture: GPUTexture, commandEncoder: GPUCommandEncoder): void {
        this.width = texture.width;
        this.height = texture.height;
        this.format = texture.format;
        this.paddedBytesPerRow = alignedBytesPerRow(this.width, this.format);

        const bufferSize = this.paddedBytesPerRow * this.height;

        this.stagingBuffer = device.createBuffer({
            label: 'Frame Capture Staging',
            size: bufferSize,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        });

        commandEncoder.copyTextureToBuffer(
            { texture },
            { buffer: this.stagingBuffer, bytesPerRow: this.paddedBytesPerRow, rowsPerImage: this.height },
            { width: this.width, height: this.height },
        );
    }

    /**
     * Waits for GPU completion, reads back the staging buffer, and resolves the pending capture.
     *
     * @param device - WebGPU device (used for onSubmittedWorkDone).
     */
    async resolve(device: GPUDevice): Promise<void> {
        const resolve = this.pendingResolve;
        const reject = this.pendingReject;
        const buffer = this.stagingBuffer;

        // Copied before the first await: the next capture in this slot overwrites the fields.
        const { width, height, paddedBytesPerRow, format } = this;

        // Clear pending state immediately so the next frame is not affected.
        this.pendingResolve = null;
        this.pendingReject = null;
        this.stagingBuffer = null;

        if (!resolve || !reject || !buffer) {
            return;
        }

        try {
            await device.queue.onSubmittedWorkDone();
            await buffer.mapAsync(GPUMapMode.READ);

            const data = buffer.getMappedRange();
            const blob =
                format === HDR_CANVAS_FORMAT
                    ? await halfFloatBufferToPNG(data, width, height, paddedBytesPerRow)
                    : await pixelBufferToPNG(data, width, height, paddedBytesPerRow, format === 'bgra8unorm');

            buffer.unmap();
            buffer.destroy();
            resolve(blob);
        } catch (error) {
            buffer.destroy();
            reject(error instanceof Error ? error : new Error(String(error)));
        }
    }

    /** Clears the pending capture state and destroys any staging buffer. */
    private cleanup(): void {
        this.pendingResolve = null;
        this.pendingReject = null;

        if (this.stagingBuffer) {
            this.stagingBuffer.destroy();
            this.stagingBuffer = null;
        }
    }
}

/**
 * Encodes tightly packed straight-alpha pixels as a PNG.
 *
 * @param pixels - RGBA pixels (4 bytes per pixel, no row padding).
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 * @returns PNG-encoded Blob.
 * @throws Error when an `OffscreenCanvas` 2D context cannot be created.
 */
async function encodePNG(pixels: Uint8ClampedArray<ArrayBuffer>, width: number, height: number): Promise<Blob> {
    const imageData = new ImageData(pixels, width, height);
    const offscreen = new OffscreenCanvas(width, height);
    const ctx = offscreen.getContext('2d');

    if (!ctx) {
        throw new Error('Failed to create 2D context on OffscreenCanvas');
    }

    ctx.putImageData(imageData, 0, 0);

    return await offscreen.convertToBlob({ type: 'image/png' });
}

/**
 * Converts padded premultiplied half-float rows to packed straight-alpha 8-bit pixels.
 *
 * @param buffer - Padded RGBA half-float rows.
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 * @param paddedBytesPerRow - Bytes per row including GPU alignment padding.
 * @param pixels - Packed RGBA destination, filled with zeros by the caller.
 */
function unpackHalfFloats(
    buffer: ArrayBuffer,
    width: number,
    height: number,
    paddedBytesPerRow: number,
    pixels: Uint8ClampedArray,
): void {
    const source = new DataView(buffer);

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const src = y * paddedBytesPerRow + x * HALF_FLOAT_BYTES_PER_PIXEL;
            const dst = (y * width + x) * BYTES_PER_PIXEL;
            const alpha = Math.min(readChannel(source, src + 6), 1);

            if (alpha > 0) {
                const scale = 255 / alpha;

                // Uint8ClampedArray rounds and clamps on assignment.
                // eslint-disable-next-line security/detect-object-injection -- typed array indexed by loop counters
                pixels[dst] = readChannel(source, src) * scale;
                pixels[dst + 1] = readChannel(source, src + 2) * scale;
                pixels[dst + 2] = readChannel(source, src + 4) * scale;
                pixels[dst + 3] = alpha * 255;
            }
        }
    }
}

/**
 * Reads one half-float channel; `Float16Array` is newer than the ES2022 runtimes the engine supports.
 *
 * @param source - Mapped GPU data.
 * @param offset - Byte offset of the channel.
 * @returns Channel value, with negative values and NaN read as 0. Infinity reads as a large finite number.
 */
function readChannel(source: DataView, offset: number): number {
    const bits = source.getUint16(offset, true);

    // 0x7c00 is +Infinity. Above it are the NaNs, then every value with the sign bit set.
    if (bits > 0x7c00) {
        return 0;
    }

    const exponent = bits >> 10;
    const fraction = bits & 0x03ff;

    // Subnormals lack the implicit leading one. Both cases account for ten fraction bits.
    return exponent === 0 ? fraction * 2 ** -24 : (1024 + fraction) * 2 ** (exponent - 25);
}
