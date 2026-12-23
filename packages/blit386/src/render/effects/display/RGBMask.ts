import type { Vector2i } from '../../../utils/Vector2i';
import { FullscreenEffect } from '../FullscreenEffect';

/**
 * CRT phosphor mask: continuous red, green, and blue vertical strips with soft
 * dark gaps between them, simulating an aperture-grille CRT.
 *
 * Display-tier: at output resolution there are enough output pixels per
 * strip to read as colored stripes. {@link size} is the width of one full
 * red-green-blue group in output pixels.
 *
 * @since 1.0.3
 * @changed 1.10.2 Rewritten from scratch: softer strips, no horizontal cell borders or staggered columns.
 */
export class RGBMask extends FullscreenEffect {
    public readonly tier = 'display' as const;

    /** Mask brightness mix amount in `[0, 1]`. 0 hides the mask. */
    public intensity: number = 0.18;

    /** Width of one red-green-blue group in output (display-chain) pixels. Gaps fade out below 6 and are gone at 3. */
    public size: number = 6.0;

    /** Darkness of the gaps between strips. 0 disables, 1 strong. */
    public border: number = 0.5;

    protected readonly label = 'RGBMask';

    /** vec2 resolution + intensity + size + border + 3 pads = 32 bytes. */
    protected readonly uniformBytes = 32;

    protected readonly fragmentShader = FRAGMENT_WGSL;

    /**
     * Writes resolution, intensity, size, and border into the uniform block.
     * @param _deltaMs - Unused; effect reads public fields updated by demo code.
     * @param sourceSize - Chain attachment dimensions in pixels for this pass.
     */
    protected writeUniforms(_deltaMs: number, sourceSize: Vector2i): void {
        const u = this.uniformData;

        if (!u) {
            return;
        }

        u[0] = sourceSize.x;
        u[1] = sourceSize.y;
        u[2] = this.intensity;
        // Clamp away from 0 so the shader's division by size stays defined.
        u[3] = Math.max(this.size, 0.001);
        u[4] = this.border;
        // u[5..7] padding
    }
}

const FRAGMENT_WGSL = `
struct Params {
    resolution: vec2<f32>,
    intensity: f32,
    size: f32,
    border: f32,
    _pad0: f32,
    _pad1: f32,
    _pad2: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

const TURN = 6.28318530718;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let color = textureSample(src, samp, in.uv);
    let triad = in.uv.x * params.resolution.x / params.size;

    // Strip centers sit at 1/6, 3/6 and 5/6 of a triad. The three waves always sum to 3, so brightness is kept.
    let glow = 1.0 + cos(TURN * (triad - vec3<f32>(1.0, 3.0, 5.0) / 6.0));

    // Strips under 2 pixels wide cannot show a gap without moire, so fade it to its average darkness.
    let detail = clamp(params.size / 3.0 - 1.0, 0.0, 1.0);
    let gap = 0.5 + 0.5 * detail * cos(TURN * triad * 3.0);

    let mask = glow * (1.0 - params.border * gap);

    return vec4<f32>(mix(color.rgb, color.rgb * mask, params.intensity), color.a);
}
`;
