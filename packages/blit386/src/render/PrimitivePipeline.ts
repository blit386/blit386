import { MAX_PALETTE_SIZE } from '../assets/Palette';
import { Rect2i } from '../utils/Rect2i';
import { Vector2i } from '../utils/Vector2i';
import type { ClippedLine } from './clipLine';
import { clipBresenhamLine } from './clipLine';

/**
 * Maximum number of primitive vertices retained for a frame.
 *
 * Note: Axis-aligned lines are optimized to use 6 vertices total instead of
 * 6 vertices per pixel, dramatically reducing buffer requirements.
 */
const MAX_VERTICES = 50000;

/**
 * Number of 4-byte values per vertex: x (f32), y (f32), paletteIndex (u32).
 */
const VALUES_PER_VERTEX = 3;

/**
 * Byte stride per vertex (3 values x 4 bytes each = 12 bytes).
 */
const VERTEX_STRIDE = VALUES_PER_VERTEX * 4;

/**
 * Batched WebGPU pipeline for palette-indexed primitives.
 *
 * The pipeline collects CPU-side vertices for pixels, lines, and rectangles
 * during a frame, then uploads and draws them in `encodePass()`. Bitmap text
 * is handled by `SpritePipeline`.
 *
 * Each vertex stores a palette index. The fragment shader writes that index into
 * an `r8uint` logical target (palette lookup happens later during resolve/upscale).
 * Palette uniforms remain bound so fully transparent slots can `discard`, matching
 * prior RGBA behavior.
 */
export class PrimitivePipeline {
    /** WebGPU device, set during init(). */
    private device: GPUDevice | null = null;

    /** Render pipeline for palette-indexed geometry. */
    private pipeline: GPURenderPipeline | null = null;

    /** Uniform buffer containing screen resolution. */
    private uniformBuffer: GPUBuffer | null = null;

    /** Bind group for the uniform and palette buffers. */
    private bindGroup: GPUBindGroup | null = null;

    /** GPU vertex buffer. */
    private vertexBuffer: GPUBuffer | null = null;

    /**
     * CPU-side vertex data backing buffer.
     * Shared between {@link vertexFloats} and {@link vertexIndices} views.
     */
    private readonly vertexArrayBuffer: ArrayBuffer;

    /** Float view for writing position values (x, y). */
    private readonly vertexFloats: Float32Array;

    /** Uint32 view for writing palette index values. */
    private readonly vertexIndices: Uint32Array;

    /** Number of vertices queued for the current frame. */
    private vertexCount: number = 0;

    /** Camera offset applied to all drawing operations. */
    private cameraOffset: Vector2i = Vector2i.zero();

    /** Render target width in pixels that diagonal lines are clipped to; unbounded until `init()`. */
    private viewportWidth: number = Number.POSITIVE_INFINITY;

    /** Render target height in pixels that diagonal lines are clipped to; unbounded until `init()`. */
    private viewportHeight: number = Number.POSITIVE_INFINITY;

    /** Reused clip result so diagonal lines allocate nothing per call. */
    private readonly clippedLine: ClippedLine = { x: 0, y: 0, err: 0, steps: 0 };

    /** Overflow events recorded this frame (dropped quads). */
    private overflowCount: number = 0;

    /** Pre-allocated rect to avoid per-call allocations in hot paths. */
    private readonly tempRect: Rect2i = new Rect2i(0, 0, 0, 0);

    /**
     * Creates an empty primitive pipeline.
     * Call `init()` before encoding GPU work.
     */
    constructor() {
        this.vertexArrayBuffer = new ArrayBuffer(MAX_VERTICES * VERTEX_STRIDE);
        this.vertexFloats = new Float32Array(this.vertexArrayBuffer);
        this.vertexIndices = new Uint32Array(this.vertexArrayBuffer);
    }

    /**
     * Initializes the GPU pipeline state and backing buffers.
     *
     * @param device - WebGPU device for GPU operations.
     * @param displaySize - Render target resolution in pixels.
     * @param paletteBuffer - Shared palette uniform buffer ({@link MAX_PALETTE_SIZE} x vec4f).
     * @param targetFormat - Color attachment format for primitive output.
     */
    async init(
        device: GPUDevice,
        displaySize: Vector2i,
        paletteBuffer: GPUBuffer,
        targetFormat: GPUTextureFormat,
    ): Promise<void> {
        this.device = device;
        this.viewportWidth = displaySize.x;
        this.viewportHeight = displaySize.y;
        await this.createPipeline(displaySize, paletteBuffer, targetFormat);
    }

    /**
     * Points clip-space conversion and culling at a new render target size, keeping the pipeline and buffers.
     *
     * @param displaySize - New render target resolution in pixels.
     */
    resize(displaySize: Vector2i): void {
        this.viewportWidth = displaySize.x;
        this.viewportHeight = displaySize.y;

        if (this.device && this.uniformBuffer) {
            this.device.queue.writeBuffer(this.uniformBuffer, 0, new Float32Array([displaySize.x, displaySize.y]));
        }
    }

    /**
     * Sets the camera offset applied to all drawing operations.
     *
     * @param offset - Camera position in pixels.
     */
    setCameraOffset(offset: Vector2i): void {
        this.cameraOffset = offset;
    }

    /**
     * Draws a filled rectangle using two triangles.
     *
     * @param rect - Rectangle bounds in pixel coordinates.
     * @param paletteIndex - Palette color index.
     */
    drawRectFill(rect: Rect2i, paletteIndex: number): void {
        // A non-positive size draws nothing, as on the software backend (cullMode 'none' would fill it mirrored).
        if (rect.width <= 0 || rect.height <= 0) {
            return;
        }

        const x0 = rect.x;
        const y0 = rect.y;
        const x1 = rect.x + rect.width;
        const y1 = rect.y + rect.height;

        this.addQuad(x0, y0, x1, y1, paletteIndex);
    }

    /**
     * Draws a single pixel as a 1x1 filled rectangle.
     *
     * @param pos - Pixel position.
     * @param paletteIndex - Palette color index.
     */
    drawPixel(pos: Vector2i, paletteIndex: number): void {
        // Use pre-allocated rect to avoid allocation per pixel.
        this.tempRect.set(pos.x, pos.y, 1, 1);
        this.drawRectFill(this.tempRect, paletteIndex);
    }

    /**
     * Draws a single pixel at raw coordinates.
     * More efficient than `drawPixel()` when coordinates are already unpacked.
     *
     * @param x - X position.
     * @param y - Y position.
     * @param paletteIndex - Palette color index.
     */
    drawPixelXY(x: number, y: number, paletteIndex: number): void {
        this.addQuad(x, y, x + 1, y + 1, paletteIndex);
    }

    /**
     * Draws a line using optimized quad rendering for axis-aligned lines,
     * falling back to Bresenham's algorithm for diagonal lines.
     *
     * Horizontal and vertical lines are emitted as a single quad. Diagonal
     * lines fall back to Bresenham-style pixel steps for pixel-art fidelity.
     *
     * @param p0 - Start point.
     * @param p1 - End point.
     * @param paletteIndex - Palette color index.
     */
    drawLine(p0: Vector2i, p1: Vector2i, paletteIndex: number): void {
        // Vector2i already guarantees integers; |0 also pins them to the 32-bit range clipBresenhamLine is exact for.
        const x0 = p0.x | 0;
        const y0 = p0.y | 0;
        const x1 = p1.x | 0;
        const y1 = p1.y | 0;

        // Optimization: Axis-aligned lines use a single quad (6 vertices total).
        // This provides ~600x vertex reduction for typical grid lines.
        if (y0 === y1) {
            // Horizontal line: single 1px-tall quad.
            const minX = Math.min(x0, x1);
            const maxX = Math.max(x0, x1);

            this.tempRect.set(minX, y0, maxX - minX + 1, 1);
            this.drawRectFill(this.tempRect, paletteIndex);

            return;
        }

        if (x0 === x1) {
            // Vertical line: single 1px-wide quad.
            const minY = Math.min(y0, y1);
            const maxY = Math.max(y0, y1);

            this.tempRect.set(x0, minY, 1, maxY - minY + 1);
            this.drawRectFill(this.tempRect, paletteIndex);

            return;
        }

        // Diagonal lines: fall back to Bresenham for pixel-perfect rendering.
        this.drawLineBresenham(x0, y0, x1, y1, paletteIndex);
    }

    /**
     * Draws a rectangle outline using four 1-pixel quads.
     * Emits quads directly rather than delegating to `drawLine()`.
     *
     * @param rect - Rectangle bounds.
     * @param paletteIndex - Palette color index.
     */
    drawRect(rect: Rect2i, paletteIndex: number): void {
        // A non-positive size draws nothing, as on the software backend.
        if (rect.width <= 0 || rect.height <= 0) {
            return;
        }

        const x0 = rect.x;
        const y0 = rect.y;
        const x1 = rect.x + rect.width - 1;
        const y1 = rect.y + rect.height - 1;

        // Draw 4-line quads directly using the pre-allocated tempRect.
        // This avoids 4 function calls to drawLine and their overhead.

        // Top line (horizontal): from (x0, y0) to (x1, y0), 1px tall.
        this.tempRect.set(x0, y0, x1 - x0 + 1, 1);
        this.drawRectFill(this.tempRect, paletteIndex);

        // Bottom line (horizontal): from (x0, y1) to (x1, y1), 1px tall.
        this.tempRect.set(x0, y1, x1 - x0 + 1, 1);
        this.drawRectFill(this.tempRect, paletteIndex);

        // Left line (vertical): from (x0, y0+1) to (x0, y1-1), 1px wide.
        // Shortened to avoid corner overlap with top/bottom lines.
        if (y1 - y0 > 1) {
            this.tempRect.set(x0, y0 + 1, 1, y1 - y0 - 1);
            this.drawRectFill(this.tempRect, paletteIndex);
        }

        // Right line (vertical): from (x1, y0+1) to (x1, y1-1), 1px wide.
        // Shortened to avoid corner overlap with top/bottom lines.
        if (y1 - y0 > 1) {
            this.tempRect.set(x1, y0 + 1, 1, y1 - y0 - 1);
            this.drawRectFill(this.tempRect, paletteIndex);
        }
    }

    /**
     * Fills a rectangular region with a palette-indexed color.
     * Alias for `drawRectFill()` kept for renderer API consistency.
     *
     * @param rect - Region to fill.
     * @param paletteIndex - Palette color index.
     */
    clearRect(rect: Rect2i, paletteIndex: number): void {
        this.drawRectFill(rect, paletteIndex);
    }

    /**
     * Uploads accumulated primitive vertices and encodes draw calls.
     * No-op when nothing has been queued for the current frame.
     *
     * @param renderPass - Active render pass encoder.
     */
    encodePass(renderPass: GPURenderPassEncoder): void {
        if (this.vertexCount === 0) {
            return;
        }

        this.upload();
        this.encodeRange(renderPass, 0, this.vertexCount);
    }

    /**
     * Uploads every vertex queued this frame in one write. Call once per frame before
     * {@link encodeRange}.
     */
    upload(): void {
        if (this.vertexCount === 0) {
            return;
        }

        // Safe assertions: these resources are created in init() before any rendering.
        (this.device as GPUDevice).queue.writeBuffer(
            this.vertexBuffer as GPUBuffer,
            0,
            this.vertexArrayBuffer,
            0,
            this.vertexCount * VERTEX_STRIDE,
        );
    }

    /**
     * Encodes one draw over a range of the uploaded vertices, so a caller can interleave primitive
     * ranges with sprite batches in call order (see `SceneBatch`).
     *
     * @param renderPass - Active render pass encoder.
     * @param firstVertex - First vertex of the range.
     * @param vertexCount - Number of vertices to draw; `0` encodes nothing.
     */
    encodeRange(renderPass: GPURenderPassEncoder, firstVertex: number, vertexCount: number): void {
        if (vertexCount === 0) {
            return;
        }

        renderPass.setPipeline(this.pipeline as GPURenderPipeline);
        renderPass.setBindGroup(0, this.bindGroup as GPUBindGroup);
        renderPass.setVertexBuffer(0, this.vertexBuffer as GPUBuffer);

        renderPass.draw(vertexCount, 1, firstVertex, 0);
    }

    /**
     * Clears per-frame vertex state.
     */
    reset(): void {
        this.vertexCount = 0;
        this.overflowCount = 0;
    }

    /**
     * Overflow events recorded since the last {@link reset} (dropped quads).
     *
     * @returns Per-frame primitive overflow count.
     */
    getFrameOverflowCount(): number {
        return this.overflowCount;
    }

    /**
     * Primitive vertices queued for GPU submission this frame.
     *
     * @returns Vertex count queued this frame.
     */
    getFrameSubmittedVertices(): number {
        return this.vertexCount;
    }

    /**
     * Creates shader modules, pipeline state, and GPU buffers for primitive draws.
     *
     * @param displaySize - Render target resolution in pixels.
     * @param paletteBuffer - Shared palette uniform buffer.
     * @param targetFormat - Color attachment format for primitive output.
     */
    private async createPipeline(
        displaySize: Vector2i,
        paletteBuffer: GPUBuffer,
        targetFormat: GPUTextureFormat,
    ): Promise<void> {
        const device = this.device as GPUDevice;

        this.uniformBuffer?.destroy();
        this.uniformBuffer = null;
        this.vertexBuffer?.destroy();
        this.vertexBuffer = null;
        this.bindGroup = null;
        this.pipeline = null;

        const shaderModule = device.createShaderModule({
            label: 'Primitive Shader',
            code: `
                struct Uniforms {
                    resolution: vec2<f32>,
                }

                struct Palette {
                    colors: array<vec4<f32>, ${MAX_PALETTE_SIZE}>,
                }

                @group(0) @binding(0) var<uniform> uniforms: Uniforms;
                @group(0) @binding(1) var<uniform> palette: Palette;

                struct VertexInput {
                    @location(0) position: vec2<f32>,
                    @location(1) paletteIndex: u32,
                }

                struct VertexOutput {
                    @builtin(position) position: vec4<f32>,
                    // @interpolate(flat) prevents the GPU from blending u32 values
                    // between triangle vertices, which would corrupt palette lookups.
                    @location(0) @interpolate(flat) paletteIndex: u32,
                }

                @vertex
                fn vs_main(input: VertexInput) -> VertexOutput {
                    var output: VertexOutput;

                    let clipX = (input.position.x / uniforms.resolution.x) * 2.0 - 1.0;
                    let clipY = 1.0 - (input.position.y / uniforms.resolution.y) * 2.0;

                    output.position = vec4<f32>(clipX, clipY, 0.0, 1.0);
                    output.paletteIndex = input.paletteIndex;

                    return output;
                }

                @fragment
                fn fs_main(input: VertexOutput) -> @location(0) u32 {
                    let color = palette.colors[input.paletteIndex];
                    if (color.a == 0.0) { discard; }
                    return input.paletteIndex;
                }
            `,
        });

        this.pipeline = device.createRenderPipeline({
            label: 'Primitive Pipeline',
            layout: 'auto',
            vertex: {
                module: shaderModule,
                entryPoint: 'vs_main',
                buffers: [
                    {
                        arrayStride: VERTEX_STRIDE,
                        attributes: [
                            { shaderLocation: 0, offset: 0, format: 'float32x2' }, // position
                            { shaderLocation: 1, offset: 2 * 4, format: 'uint32' }, // paletteIndex
                        ],
                    },
                ],
            },
            fragment: {
                module: shaderModule,
                entryPoint: 'fs_main',
                targets: [
                    {
                        format: targetFormat,
                    },
                ],
            },
            primitive: { topology: 'triangle-list', cullMode: 'none' },
        });

        this.uniformBuffer = device.createBuffer({
            label: 'Primitive Uniform Buffer',
            size: 8, // vec2
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });

        device.queue.writeBuffer(this.uniformBuffer, 0, new Float32Array([displaySize.x, displaySize.y]));

        // Safe assertion: pipeline is created above.
        this.bindGroup = device.createBindGroup({
            label: 'Primitive Bind Group',
            layout: (this.pipeline as GPURenderPipeline).getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: this.uniformBuffer } },
                { binding: 1, resource: { buffer: paletteBuffer } },
            ],
        });

        this.vertexBuffer = device.createBuffer({
            label: 'Primitive Vertex Buffer',
            size: this.vertexArrayBuffer.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
    }

    /**
     * Draws a diagonal line using Bresenham's line algorithm.
     * Produces pixel-perfect lines without antialiasing by emitting 1x1 quads
     * for each stepped pixel.
     *
     * @param x0 - Start X coordinate.
     * @param y0 - Start Y coordinate.
     * @param x1 - End X coordinate.
     * @param y1 - End Y coordinate.
     * @param paletteIndex - Palette color index.
     */
    private drawLineBresenham(x0: number, y0: number, x1: number, y1: number, paletteIndex: number): void {
        // Off-screen pixels cost buffer space and walk time, so start at the first visible pixel.
        const minX = this.cameraOffset.x;
        const minY = this.cameraOffset.y;
        const clip = this.clippedLine;

        if (
            !clipBresenhamLine(
                x0,
                y0,
                x1,
                y1,
                minX,
                minY,
                minX + this.viewportWidth - 1,
                minY + this.viewportHeight - 1,
                clip,
            )
        ) {
            return;
        }

        const dx = Math.abs(x1 - x0);
        const dy = Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1;
        const sy = y0 < y1 ? 1 : -1;
        let err = clip.err;
        let cx = clip.x;
        let cy = clip.y;

        for (let i = 0; i < clip.steps; i++) {
            // A full buffer drops every further pixel, so stop walking the line.
            if (!this.addQuad(cx, cy, cx + 1, cy + 1, paletteIndex)) {
                break;
            }

            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                cx += sx;
            }
            if (e2 < dx) {
                err += dx;
                cy += sy;
            }
        }
    }

    /**
     * Adds one quad (6 vertices, 2 triangles) as a unit, so a frame never holds half a quad.
     * When the frame buffer cannot hold all 6 vertices the quad is dropped, counted once, and
     * the first drop per frame warns.
     *
     * @param x0 - Left edge in pixels.
     * @param y0 - Top edge in pixels.
     * @param x1 - Right edge in pixels.
     * @param y1 - Bottom edge in pixels.
     * @param paletteIndex - Palette color index (written as uint32).
     * @returns `false` when the quad was dropped because the frame buffer is full.
     */
    private addQuad(x0: number, y0: number, x1: number, y1: number, paletteIndex: number): boolean {
        const index = this.vertexCount * VALUES_PER_VERTEX;

        if (index + 6 * VALUES_PER_VERTEX > this.vertexFloats.length) {
            if (this.overflowCount === 0) {
                console.warn('[PrimitivePipeline] Primitive buffer capacity exceeded for this frame, quad dropped');
            }

            this.overflowCount++;

            return false;
        }

        this.writeVertex(x0, y0, paletteIndex);
        this.writeVertex(x1, y0, paletteIndex);
        this.writeVertex(x0, y1, paletteIndex);

        this.writeVertex(x1, y0, paletteIndex);
        this.writeVertex(x1, y1, paletteIndex);
        this.writeVertex(x0, y1, paletteIndex);

        return true;
    }

    /**
     * Writes a single vertex. Callers must have checked capacity (see {@link addQuad}).
     *
     * @param x - X position in pixels.
     * @param y - Y position in pixels.
     * @param paletteIndex - Palette color index (written as uint32).
     */
    private writeVertex(x: number, y: number, paletteIndex: number): void {
        const index = this.vertexCount * VALUES_PER_VERTEX;

        // eslint-disable-next-line security/detect-object-injection
        this.vertexFloats[index] = x - this.cameraOffset.x;
        this.vertexFloats[index + 1] = y - this.cameraOffset.y;

        this.vertexIndices[index + 2] = paletteIndex;

        this.vertexCount++;
    }
}
