import type { BitmapFont } from '../assets/BitmapFont';
import { MAX_PALETTE_SIZE, TRANSPARENT_PALETTE_INDEX } from '../assets/Palette';
import type { SpriteSheet } from '../assets/SpriteSheet';
import type { Rect2i } from '../utils/Rect2i';
import { Vector2i } from '../utils/Vector2i';
import type { SpriteOrientation } from './SpriteOrientation';
import { SPRITE_ORIENTATIONS, SPRITE_UV_CORNERS } from './SpriteOrientation';

/**
 * Maximum number of sprite vertices retained for a frame.
 *
 * Manual-sync hazard: `packages/demos/src/bunnymark.js` copies this value and the 6
 * vertices per quad (`quadSize` below) so the demo can stop submitting sprites before
 * this buffer drops them. Change both together. Do not raise the cap from the demo.
 */
const MAX_VERTICES = 50000;

/**
 * Number of values per vertex: x (f32), y (f32), u (f32), v (f32), paletteOffset (u32).
 */
const VALUES_PER_VERTEX = 5;

/**
 * Byte stride per vertex: 5 values * 4 bytes.
 */
const VERTEX_STRIDE = 20;

/** One texture batch: a run of vertices drawn with one per-texture bind group. */
type Batch = { bindGroup: GPUBindGroup; vertexStart: number; vertexCount: number };

/**
 * Batched WebGPU pipeline for indexed-palette sprite rendering.
 *
 * Sprites are stored as `r8uint` palette-index textures. The fragment shader
 * loads sprite texels, applies `paletteOffset`, and writes the combined
 * palette index into the logical `r8uint` framebuffer (colors resolve later).
 * Palette uniforms are still used to `discard` pixels mapped to fully transparent
 * palette slots.
 *
 * Vertices are collected during a frame, split into a new batch at each texture
 * switch (or {@link endBatch}), and emitted as one draw call per batch.
 */
export class SpritePipeline {
    /** WebGPU device, set during init(). */
    private device: GPUDevice | null = null;

    /** Render pipeline for indexed sprites. */
    private pipeline: GPURenderPipeline | null = null;

    /** Uniform buffer containing screen resolution. */
    private uniformBuffer: GPUBuffer | null = null;

    /** Shared palette uniform buffer ({@link MAX_PALETTE_SIZE} x vec4f). */
    private paletteBuffer: GPUBuffer | null = null;

    /** Bind group 0: uniforms + palette (shared across all textures). */
    private sharedBindGroup: GPUBindGroup | null = null;

    /** GPU vertex buffer. */
    private vertexBuffer: GPUBuffer | null = null;

    /** Backing buffer for all vertex data. */
    private readonly vertexArrayBuffer: ArrayBuffer;

    /** Float32 view over vertexArrayBuffer - for x, y, u, v (indices i*5+0..+3). */
    private readonly vertexFloats: Float32Array;

    /** Uint32 view over vertexArrayBuffer - for paletteOffset (index i*5+4). */
    private readonly vertexUints: Uint32Array;

    /** Number of vertices in the current (unflushed) batch. */
    private vertexCount: number = 0;

    /** Camera offset applied to all drawing operations. */
    private cameraOffset: Vector2i = Vector2i.zero();

    /** Currently bound texture for sprite rendering. */
    private currentTexture: GPUTexture | null = null;

    /** Currently bound group-1 bind group for sprite rendering. */
    private currentBindGroup: GPUBindGroup | null = null;

    /** Cache of per-texture bind groups (group 1) for reuse. WeakMap allows GC to collect destroyed textures. */
    private textureBindGroups: WeakMap<GPUTexture, GPUBindGroup> = new WeakMap();

    /** Closed batches this frame, in call order; a texture switch or {@link endBatch} closes one. */
    private readonly batches: Batch[] = [];

    /**
     * Pool of reusable batch-entry objects, indexed in parallel with {@link batches}.
     * Never truncated by {@link reset}, so a steady-state batch count reuses the same
     * objects frame after frame instead of allocating a fresh literal per flush.
     */
    private readonly batchEntryPool: Batch[] = [];

    /** Total sprite vertices across all flushed batches. */
    private totalVertices: number = 0;

    /** Overflow events recorded this frame (dropped quads). */
    private overflowCount: number = 0;

    /** Pre-allocated vector for character positions in drawBitmapText. */
    private readonly tempVec: Vector2i = new Vector2i(0, 0);

    /** Pre-allocated vector for sprite size in drawSprite. */
    private readonly tempSize: Vector2i = new Vector2i(0, 0);

    /** Pre-allocated UV scratch object for drawSprite, written by SpriteSheet.getUVsTo. */
    private readonly tempUV: { u0: number; v0: number; u1: number; v1: number } = { u0: 0, v0: 0, u1: 0, v1: 0 };

    /** Scratch destination origin for {@link drawSpriteStretched}. */
    private readonly tempPos: Vector2i = new Vector2i(0, 0);

    /** Scratch UV corners for {@link drawSpriteStretched}: TL, TR, BL, BR as (u, v) pairs. */
    private readonly stretchUV = new Float64Array(8);

    /**
     * Creates an empty sprite pipeline.
     * Call `init()` before encoding GPU work.
     */
    constructor() {
        this.vertexArrayBuffer = new ArrayBuffer(MAX_VERTICES * VERTEX_STRIDE);
        this.vertexFloats = new Float32Array(this.vertexArrayBuffer);
        this.vertexUints = new Uint32Array(this.vertexArrayBuffer);
    }

    /**
     * Initializes the GPU pipeline state and vertex buffer.
     *
     * @param device - WebGPU device for GPU operations.
     * @param displaySize - Render target resolution in pixels.
     * @param paletteBuffer - Shared palette uniform buffer ({@link MAX_PALETTE_SIZE} x vec4f).
     * @param targetFormat - Color attachment format for sprite output.
     */
    async init(
        device: GPUDevice,
        displaySize: Vector2i,
        paletteBuffer: GPUBuffer,
        targetFormat: GPUTextureFormat,
    ): Promise<void> {
        this.device = device;
        this.paletteBuffer = paletteBuffer;

        await this.createPipeline(displaySize, targetFormat);
    }

    /**
     * Points clip-space conversion at a new render target size, keeping the pipeline and buffers.
     *
     * @param displaySize - New render target resolution in pixels.
     */
    resize(displaySize: Vector2i): void {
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
     * Draws a sprite region from an indexed sprite sheet.
     *
     * @param spriteSheet - Source sprite sheet (must have been indexized).
     * @param srcRect - Region to copy from the sprite sheet.
     * @param destPos - Screen position to draw at.
     * @param paletteOffset - Index offset added to every sprite pixel at draw time (default 0).
     */
    drawSprite(spriteSheet: SpriteSheet, srcRect: Rect2i, destPos: Vector2i, paletteOffset: number = 0): void {
        const texture = spriteSheet.getTexture(this.device as GPUDevice);

        // Use a pre-allocated object for UVs to avoid allocation.
        const uvs = spriteSheet.getUVsTo(srcRect, this.tempUV);

        // Use a pre-allocated vector for size to avoid allocation.
        this.tempSize.set(srcRect.width, srcRect.height);

        this.drawTexturedQuad(
            texture,
            destPos,
            this.tempSize,
            uvs.u0,
            uvs.v0,
            uvs.u1,
            uvs.v0,
            uvs.u0,
            uvs.v1,
            uvs.u1,
            uvs.v1,
            paletteOffset,
        );
    }

    /**
     * Draws a flipped / quarter-turned sprite region by permuting which source UV corner lands on
     * which quad corner. No shader or uniform change: the vertex layout is the same as {@link drawSprite}.
     *
     * @param spriteSheet - Source sprite sheet (must have been indexized).
     * @param srcRect - Region to copy from the sprite sheet.
     * @param destPos - Screen position of the post-flags footprint's top-left corner.
     * @param paletteOffset - Index offset added to every sprite pixel at draw time.
     * @param orientation - Row of {@link SPRITE_ORIENTATIONS}, from `resolveSpriteOrientation`.
     */
    drawSpriteOriented(
        spriteSheet: SpriteSheet,
        srcRect: Rect2i,
        destPos: Vector2i,
        paletteOffset: number,
        orientation: number,
    ): void {
        const texture = spriteSheet.getTexture(this.device as GPUDevice);
        const uvs = spriteSheet.getUVsTo(srcRect, this.tempUV);
        // eslint-disable-next-line security/detect-object-injection
        const swap = (SPRITE_ORIENTATIONS[orientation] as SpriteOrientation).swap;

        this.tempSize.set(swap ? srcRect.height : srcRect.width, swap ? srcRect.width : srcRect.height);

        // Source corner per screen corner (TL, TR, BL, BR): bit 0 = right (u1), bit 1 = bottom (v1).
        // `orientation` comes from resolveSpriteOrientation (0-7), so all four reads are in range.
        const base = orientation * 4;
        // eslint-disable-next-line security/detect-object-injection
        const tl = SPRITE_UV_CORNERS[base] as number;
        const tr = SPRITE_UV_CORNERS[base + 1] as number;
        const bl = SPRITE_UV_CORNERS[base + 2] as number;
        const br = SPRITE_UV_CORNERS[base + 3] as number;

        this.drawTexturedQuad(
            texture,
            destPos,
            this.tempSize,
            tl & 1 ? uvs.u1 : uvs.u0,
            tl & 2 ? uvs.v1 : uvs.v0,
            tr & 1 ? uvs.u1 : uvs.u0,
            tr & 2 ? uvs.v1 : uvs.v0,
            bl & 1 ? uvs.u1 : uvs.u0,
            bl & 2 ? uvs.v1 : uvs.v0,
            br & 1 ? uvs.u1 : uvs.u0,
            br & 2 ? uvs.v1 : uvs.v0,
            paletteOffset,
        );
    }

    /**
     * Draws the post-flags footprint of `srcRect` stretched into a `destW x destH` box (integer scale or a
     * `Rect2i` destination). Footprint-space UV edges are shifted by a quarter destination pixel, in
     * footprint texels (`-1 / (4 * destW)` on x, `-1 / (4 * destH)` on y), before mapping back to the
     * source, so float32 exact ties land on the lower texel and match the software renderer's
     * `stretchSampleIndex`. Non-tie samples sit at least `1 / (2 * destW)` texels from an edge, so the shift
     * leaves them alone. No shader or vertex-layout change.
     *
     * @param spriteSheet - Source sprite sheet (must have been indexized).
     * @param srcRect - Region to copy from the sprite sheet.
     * @param destX - Box left edge in screen pixels.
     * @param destY - Box top edge in screen pixels.
     * @param destW - Box width in pixels (at least 1).
     * @param destH - Box height in pixels (at least 1).
     * @param paletteOffset - Index offset added to every sprite pixel at draw time.
     * @param orientation - Row of {@link SPRITE_ORIENTATIONS}, `0`-`7`.
     */
    drawSpriteStretched(
        spriteSheet: SpriteSheet,
        srcRect: Rect2i,
        destX: number,
        destY: number,
        destW: number,
        destH: number,
        paletteOffset: number,
        orientation: number,
    ): void {
        const texture = spriteSheet.getTexture(this.device as GPUDevice);
        // eslint-disable-next-line security/detect-object-injection
        const row = SPRITE_ORIENTATIONS[orientation] as SpriteOrientation;
        const fw = row.swap ? srcRect.height : srcRect.width;
        const fh = row.swap ? srcRect.width : srcRect.height;

        // An empty or inverted source draws nothing, as on the software backend.
        if (fw <= 0 || fh <= 0) {
            return;
        }

        const px0 = -1 / (4 * destW);
        const py0 = -1 / (4 * destH);
        const px1 = fw + px0;
        const py1 = fh + py0;
        const uv = this.stretchUV;

        for (let corner = 0; corner < 4; corner++) {
            const px = corner & 1 ? px1 : px0;
            const py = corner & 2 ? py1 : py0;
            // Invert the point map: footprint point -> source point.
            const u = row.flipX ? fw - px : px;
            const v = row.flipY ? fh - py : py;

            uv[corner * 2] = (srcRect.x + (row.swap ? v : u)) / spriteSheet.width;
            uv[corner * 2 + 1] = (srcRect.y + (row.swap ? u : v)) / spriteSheet.height;
        }

        this.tempPos.set(destX, destY);
        this.tempSize.set(destW, destH);

        this.drawTexturedQuad(
            texture,
            this.tempPos,
            this.tempSize,
            uv[0] as number,
            uv[1] as number,
            uv[2] as number,
            uv[3] as number,
            uv[4] as number,
            uv[5] as number,
            uv[6] as number,
            uv[7] as number,
            paletteOffset,
        );
    }

    /**
     * Draws text using a bitmap font through the indexed sprite pipeline.
     * Renders each character as a textured sprite using glyph metadata from the font.
     *
     * @param font - Bitmap font with character glyphs (underlying sheet must be indexized).
     * @param pos - Text position (top-left corner).
     * @param text - String to render.
     * @param paletteOffset - Index offset applied to every glyph pixel (default 0).
     */
    drawBitmapText(font: BitmapFont, pos: Vector2i, text: string, paletteOffset: number = 0): void {
        const spriteSheet = font.getSpriteSheet();
        let cursorX = pos.x;
        const len = text.length;

        // Iterate code points (like SoftwareRenderer and BitmapFont.measureText) without allocating.
        for (let i = 0; i < len; i++) {
            const code = text.codePointAt(i) ?? 0;

            if (code > 0xffff) {
                i++; // Skip the low surrogate.
            }

            const glyph = font.getGlyphByCode(code);

            if (glyph) {
                // Use a pre-allocated vector to avoid allocation per character.
                this.tempVec.set(cursorX + glyph.offsetX, pos.y + glyph.offsetY);
                this.drawSprite(spriteSheet, glyph.rect, this.tempVec, paletteOffset);

                cursorX += glyph.advance;
            }
        }
    }

    /**
     * Uploads accumulated sprite data and encodes draw calls for each texture batch.
     * No-op when nothing has been queued for the current frame.
     *
     * @param renderPass - Active render pass encoder.
     */
    encodePass(renderPass: GPURenderPassEncoder): void {
        const batchCount = this.endBatch();

        this.upload();
        this.encodeBatches(renderPass, 0, batchCount);
    }

    /**
     * Closes the open texture batch, so later quads start a new one.
     *
     * @returns Number of closed batches this frame, the end mark for {@link encodeBatches}.
     */
    endBatch(): number {
        this.flushCurrentBatch();

        return this.batches.length;
    }

    /**
     * Uploads every closed batch's vertices in one write. Call {@link endBatch} first, and once
     * per frame before {@link encodeBatches}.
     */
    upload(): void {
        if (this.totalVertices === 0) {
            return;
        }

        // Safe assertions: these resources are created in init() before any rendering.
        (this.device as GPUDevice).queue.writeBuffer(
            this.vertexBuffer as GPUBuffer,
            0,
            this.vertexArrayBuffer,
            0,
            this.totalVertices * VERTEX_STRIDE,
        );
    }

    /**
     * Encodes the closed batches `from` (inclusive) to `to` (exclusive), so a caller can interleave
     * sprite batches with primitive ranges in call order (see `SceneBatch`).
     *
     * @param renderPass - Active render pass encoder.
     * @param from - First batch index.
     * @param to - Batch index to stop before; equal to `from` encodes nothing.
     */
    encodeBatches(renderPass: GPURenderPassEncoder, from: number, to: number): void {
        if (from >= to) {
            return;
        }

        renderPass.setPipeline(this.pipeline as GPURenderPipeline);
        renderPass.setVertexBuffer(0, this.vertexBuffer as GPUBuffer);
        renderPass.setBindGroup(0, this.sharedBindGroup as GPUBindGroup);

        // Draw each batch with its own per-texture bind group (group 1).
        for (let i = from; i < to; i++) {
            // eslint-disable-next-line security/detect-object-injection
            const batch = this.batches[i] as Batch;

            renderPass.setBindGroup(1, batch.bindGroup);
            renderPass.draw(batch.vertexCount, 1, batch.vertexStart, 0);
        }
    }

    /**
     * Clears all per-frame batching state.
     */
    reset(): void {
        this.vertexCount = 0;
        this.totalVertices = 0;
        this.batches.length = 0;
        this.currentTexture = null;
        this.currentBindGroup = null;
        this.overflowCount = 0;
    }

    /**
     * Overflow events recorded since the last {@link reset} (dropped quads).
     *
     * @returns Per-frame sprite overflow count.
     */
    getFrameOverflowCount(): number {
        return this.overflowCount;
    }

    /**
     * Sprite vertices queued for GPU submission this frame (flushed + pending).
     *
     * @returns Total vertex count across all batches.
     */
    getFrameSubmittedVertices(): number {
        return this.totalVertices + this.vertexCount;
    }

    /**
     * Creates shader modules, pipeline state, and GPU buffers.
     *
     * @param displaySize - Render target resolution in pixels.
     * @param targetFormat - Color attachment format for sprite output.
     */
    private async createPipeline(displaySize: Vector2i, targetFormat: GPUTextureFormat): Promise<void> {
        const device = this.device as GPUDevice;

        // A re-run of init() replaces everything: cached texture groups and queued batches came from the old
        // 'auto' layout, so both go.
        this.uniformBuffer?.destroy();
        this.uniformBuffer = null;
        this.vertexBuffer?.destroy();
        this.vertexBuffer = null;
        this.textureBindGroups = new WeakMap();
        this.reset();

        const shaderModule = device.createShaderModule({
            label: 'Sprite Shader',
            code: `
                struct Uniforms {
                    resolution: vec2<f32>,
                }

                struct Palette {
                    colors: array<vec4<f32>, ${MAX_PALETTE_SIZE}>,
                }

                @group(0) @binding(0) var<uniform> uniforms: Uniforms;
                @group(0) @binding(1) var<uniform> palette: Palette;
                @group(1) @binding(0) var spriteTexture: texture_2d<u32>;

                struct VertexInput {
                    @location(0) position: vec2<f32>,
                    @location(1) uv: vec2<f32>,
                    @location(2) paletteOffset: u32,
                }

                struct VertexOutput {
                    @builtin(position) position: vec4<f32>,
                    @location(0) uv: vec2<f32>,
                    @location(1) @interpolate(flat) paletteOffset: u32,
                }

                @vertex
                fn vs_main(input: VertexInput) -> VertexOutput {
                    var out: VertexOutput;

                    let cx = (input.position.x / uniforms.resolution.x) * 2.0 - 1.0;
                    let cy = 1.0 - (input.position.y / uniforms.resolution.y) * 2.0;

                    out.position = vec4<f32>(cx, cy, 0.0, 1.0);
                    out.uv = input.uv;
                    out.paletteOffset = input.paletteOffset;

                    return out;
                }

                @fragment
                fn fs_main(input: VertexOutput) -> @location(0) u32 {
                    let dims = textureDimensions(spriteTexture);
                    let coords = vec2<i32>(floor(input.uv * vec2<f32>(dims)));

                    // A source rect past the sheet edge: discard like the software blit, never load out of bounds.
                    if (any(coords < vec2<i32>(0)) || any(coords >= vec2<i32>(dims))) { discard; }

                    // r8uint: single-channel unsigned integer index.
                    let rawIndex = textureLoad(spriteTexture, coords, 0).r;

                    if (rawIndex == ${TRANSPARENT_PALETTE_INDEX}u) { discard; }

                    let combined = rawIndex + input.paletteOffset;
                    // Past the palette: discard like the software backend, never clamp onto slot 255.
                    if (combined >= ${MAX_PALETTE_SIZE}u) { discard; }

                    let color = palette.colors[combined];
                    if (color.a == 0.0) { discard; }

                    return combined;
                }
            `,
        });

        this.pipeline = device.createRenderPipeline({
            label: 'Sprite Pipeline',
            layout: 'auto',
            vertex: {
                module: shaderModule,
                entryPoint: 'vs_main',
                buffers: [
                    {
                        arrayStride: VERTEX_STRIDE,
                        attributes: [
                            { shaderLocation: 0, offset: 0, format: 'float32x2' }, // position
                            { shaderLocation: 1, offset: 2 * 4, format: 'float32x2' }, // uv
                            { shaderLocation: 2, offset: 4 * 4, format: 'uint32' }, // paletteOffset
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
            label: 'Sprite Uniform Buffer',
            size: 8, // vec2<f32>
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });

        device.queue.writeBuffer(this.uniformBuffer, 0, new Float32Array([displaySize.x, displaySize.y]));

        this.vertexBuffer = device.createBuffer({
            label: 'Sprite Vertex Buffer',
            size: this.vertexArrayBuffer.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });

        // Shared bind group (group 0): uniforms + palette - created once and reused for all textures.
        this.sharedBindGroup = device.createBindGroup({
            label: 'Sprite Shared Bind Group',
            layout: (this.pipeline as GPURenderPipeline).getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: this.uniformBuffer } },
                { binding: 1, resource: { buffer: this.paletteBuffer as GPUBuffer } },
            ],
        });
    }

    /**
     * Draws a textured quad (two triangles) to the screen.
     * Handles texture switching and keeps quad emission atomic so partial quads
     * are never left in the vertex buffer.
     *
     * @param texture - GPU r8uint index texture.
     * @param pos - Screen position (top-left corner).
     * @param size - Quad dimensions in pixels.
     * @param uTL - U at the top-left corner (0-1).
     * @param vTL - V at the top-left corner (0-1).
     * @param uTR - U at the top-right corner.
     * @param vTR - V at the top-right corner.
     * @param uBL - U at the bottom-left corner.
     * @param vBL - V at the bottom-left corner.
     * @param uBR - U at the bottom-right corner.
     * @param vBR - V at the bottom-right corner.
     * @param paletteOffset - Palette index offset for this quad.
     */
    private drawTexturedQuad(
        texture: GPUTexture,
        pos: Vector2i,
        size: Vector2i,
        uTL: number,
        vTL: number,
        uTR: number,
        vTR: number,
        uBL: number,
        vBL: number,
        uBR: number,
        vBR: number,
        paletteOffset: number,
    ): void {
        // A non-positive size draws nothing, as on the software backend (cullMode 'none' would draw it mirrored).
        if (size.x <= 0 || size.y <= 0) {
            return;
        }

        if (this.currentTexture !== texture) {
            if (this.vertexCount > 0) {
                this.flushCurrentBatch();
            }

            this.currentTexture = texture;
            this.currentBindGroup = this.getOrCreateTextureBindGroup(texture);
        }

        // Ensure there is space for a complete quad (6 vertices) before adding any.
        // This prevents partial quads that would cause rendering corruption.
        if (!this.hasSpaceForQuad()) {
            if (this.vertexCount > 0) {
                this.flushCurrentBatch();
            }

            // Check again after flush - if still no space, the buffer is full for this frame.
            if (!this.hasSpaceForQuad()) {
                console.warn('[SpritePipeline] Sprite buffer capacity exceeded for this frame, quad dropped');
                this.overflowCount++;

                return;
            }
        }

        const x0 = pos.x;
        const y0 = pos.y;
        const x1 = pos.x + size.x;
        const y1 = pos.y + size.y;

        // Triangle 1.
        this.addVertex(x0, y0, uTL, vTL, paletteOffset);
        this.addVertex(x1, y0, uTR, vTR, paletteOffset);
        this.addVertex(x0, y1, uBL, vBL, paletteOffset);

        // Triangle 2.
        this.addVertex(x1, y0, uTR, vTR, paletteOffset);
        this.addVertex(x1, y1, uBR, vBR, paletteOffset);
        this.addVertex(x0, y1, uBL, vBL, paletteOffset);
    }

    /**
     * Checks if there is enough buffer space for a complete quad (6 vertices).
     *
     * @returns True if a quad can be added without overflowing.
     */
    private hasSpaceForQuad(): boolean {
        const index = (this.totalVertices + this.vertexCount) * VALUES_PER_VERTEX;
        const quadSize = 6 * VALUES_PER_VERTEX;

        return index + quadSize <= this.vertexFloats.length;
    }

    /**
     * Saves the current sprite batch and prepares for a new texture.
     * Called automatically when the active texture changes or before encoding.
     */
    private flushCurrentBatch(): void {
        if (this.vertexCount === 0 || !this.currentBindGroup) {
            return;
        }

        let entry = this.batchEntryPool[this.batches.length];

        if (!entry) {
            entry = { bindGroup: this.currentBindGroup, vertexStart: 0, vertexCount: 0 };
            this.batchEntryPool.push(entry);
        }

        entry.bindGroup = this.currentBindGroup;
        entry.vertexStart = this.totalVertices;
        entry.vertexCount = this.vertexCount;
        this.batches.push(entry);

        this.totalVertices += this.vertexCount;
        this.vertexCount = 0;
    }

    /**
     * Adds a sprite vertex to the batch.
     * Assumes buffer space has already been verified by `drawTexturedQuad()`.
     *
     * Writes x, y, u, v as floats and paletteOffset as u32 into the shared
     * ArrayBuffer using dual typed-array views.
     *
     * @param x - X position in pixels.
     * @param y - Y position in pixels.
     * @param u - U texture coordinate.
     * @param v - V texture coordinate.
     * @param paletteOffset - Palette index offset (u32).
     */
    private addVertex(x: number, y: number, u: number, v: number, paletteOffset: number): void {
        const base = (this.totalVertices + this.vertexCount) * VALUES_PER_VERTEX;

        // eslint-disable-next-line security/detect-object-injection
        this.vertexFloats[base] = x - this.cameraOffset.x;
        this.vertexFloats[base + 1] = y - this.cameraOffset.y;
        this.vertexFloats[base + 2] = u;
        this.vertexFloats[base + 3] = v;
        this.vertexUints[base + 4] = paletteOffset;

        this.vertexCount++;
    }

    /**
     * Gets or creates a per-texture bind group (group 1) for the given texture.
     * Bind groups are cached per texture for reuse across frames.
     *
     * @param texture - r8uint GPU texture to create the bind group for.
     * @returns Bind group containing the texture view.
     */
    private getOrCreateTextureBindGroup(texture: GPUTexture): GPUBindGroup {
        const existing = this.textureBindGroups.get(texture);

        if (existing) {
            return existing;
        }

        // Safe assertions: pipeline is created in init() before any drawing.
        const bindGroup = (this.device as GPUDevice).createBindGroup({
            label: 'Sprite Texture Bind Group',
            layout: (this.pipeline as GPURenderPipeline).getBindGroupLayout(1),
            entries: [{ binding: 0, resource: texture.createView() }],
        });

        this.textureBindGroups.set(texture, bindGroup);

        return bindGroup;
    }
}
