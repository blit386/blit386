# Post-Process Effects

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/guides/post-process-effects, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

BLIT386 ships a two-tier post-process system that runs between the scene render and the swap-chain present. It is opt-in
and adds zero cost while no effect is registered. Effects are organized into two chains by what they operate on:

- Pixel tier - runs at the logical render resolution (e.g. `320×240`) on an `r8uint` index framebuffer (one byte per
  pixel: which palette slot each logical pixel uses). Hosts effects that stay palette-native: glitch shifts, mosaic
  blocks, index manipulation. Sampling uses integer `textureLoad` (no RGB averaging drift).
- Display tier - runs at the canvas output resolution (e.g. `1280×960`) on the upscaled image. Hosts effects that
  simulate the physical display: CRT scanlines, barrel curvature, RGB phosphor mask, vignette, chromatic aberration,
  bloom, and so on. Operating at output resolution lets curved sampling (barrel) express smoothly without quantizing
  onto the source pixel grid.

This guide covers the public API, the two-tier architecture, every built-in effect, the `Effect` interface for writing
your own, the bundled presets, and the upstream attribution.

For how logical, drawing buffer, CSS cap, and effect tier map to `HardwareSettings` and `BT` getters, see
[Resolution model](api-core.md#resolution-model) in the core API docs.

## Quick start

```ts twoslash
import { BT, Vector2i, BarrelDistortion, Scanlines, RGBMask, Bloom, PixelGlitch } from 'blit386';
// ---cut---
class Demo {
  glitch: PixelGlitch | null = null;

  configure() {
    return {
      displaySize: new Vector2i(320, 240), // logical pixel-art resolution
      drawingBufferSize: new Vector2i(1280, 960), // output drawing-buffer size
      outputUpscaleFilter: 'nearest' as const, // 'nearest' | 'linear'
      targetFPS: 60,
    };
  }

  async init() {
    // ... palette, sprites ...

    // Pixel tier: chunky glitch on the 320×240 framebuffer
    this.glitch = new PixelGlitch();
    this.glitch.bandHeight = 4;
    BT.effectAdd(this.glitch);

    // Display tier: a CRT look on the 1280×960 output
    for (const fx of BT.preset.crtPipBoy()) {
      BT.effectAdd(fx); // each effect declares its tier; engine routes automatically
    }

    return true;
  }
}
```

The chain is stable across frames: effects retain their state until removed. Mutate fields directly on the instance each
frame; the chain re-uploads the uniform block before its `encodePass`.

<DemoEmbed demo="crt-pipboy" title="BLIT386 PipBoy CRT demo" />

## Architecture

```text
[Demo render() draws palette indices into logical r8uint targets @ 320×240]
        ↓
[Pixel chain @ 320×240]      ← index-space: PixelGlitch, PixelMosaic, ...
        ↓
[PaletteResolveUpscalePass @ outputSize] ← LUT resolve + 'nearest' | 'linear' upscale to RGBA
        ↓
[Display chain @ outputSize] ← screen sim: BarrelDistortion, Scanlines, RGBMask, ...
        ↓
[Swap chain]
```

Invariants:

- WebGPU always keeps the logical stage index-native (`r8uint`); RGBA exists only after `PaletteResolveUpscalePass`.
- Both effect chains empty: scene → logical composite → palette resolve/upscale → swap (two render passes minimum for
  scene + resolve when no effects are registered).
- Only the pixel chain has effects: scene → pixel ping-pong → logical composite texture → resolve → swap (or display
  input when display tier is active).
- Only the display chain has effects: scene → logical composite → resolve → display chain → swap chain.
- The last display-tier effect writes to the swap chain when display effects are active; otherwise palette resolve
  writes directly to the swap chain.
- Adding a `tier='display'` effect when `drawingBufferSize` is unset fails with a clear message - display effects need
  an output buffer larger than the logical framebuffer to operate.

## API

### `BT.effectAdd`, `BT.effectRemove`, `BT.effectClear`

Signatures, the software-backend rule, and the preset helpers are in
[API: Rendering - Post-process effects](api-rendering.md#post-process-effects). What the chain does with them:

- `BT.effectAdd` appends to the chain matching the effect's `tier`. The first add allocates that chain's offscreen
  render target and the second a ping-pong target.
- `BT.effectRemove` searches both tiers; removing an effect that was never added does nothing. Removing a chain's last
  effect destroys its offscreen textures, and `BT.effectClear` does that for both chains.
- Gate every call on `BT.activeBackend === 'webgpu'`, not `BT.requestedBackend` (WebGPU may have been requested but
  fallen back) - see [Requested vs. active backend](api-core.md#requested-vs-active-backend).

### `Effect` interface

<Since symbol="Effect" />
<Since symbol="EffectTier" />

```ts twoslash
import type { Effect, EffectTier, Vector2i } from 'blit386';

export class MyEffect implements Effect {
  public readonly tier: EffectTier = 'display'; // or 'pixel'

  init(device: GPUDevice, format: GPUTextureFormat, displaySize: Vector2i): void {
    // Create pipeline, uniform buffer, sampler.
  }

  updateUniforms(deltaMs: number, sourceSize: Vector2i): void {
    // Write per-frame uniform data to the GPU.
  }

  encodePass(encoder: GPUCommandEncoder, sourceView: GPUTextureView, destView: GPUTextureView): void {
    // Begin a render pass against destView, sample sourceView, draw fullscreen triangle.
  }

  dispose?(): void {
    // Optional: destroy GPU buffers.
  }
}
```

The chain calls `init` once when the effect is added, `updateUniforms` + `encodePass` once per frame, and `dispose` once
when removed.

The base class `FullscreenEffect` handles most display-tier boilerplate (pipeline, sampler, uniform buffer, bind-group
cache). Pixel-tier effects extend `FullscreenPixelEffect`, which compiles separate WGSL for `r8uint` (`texture_2d<u32>`)
vs. RGBA paths - see [Writing a custom effect](#writing-a-custom-effect) below.

### Which settings enable which tier

The full field list is in [Hardware settings](api-core.md#hardware-settings). For effects, only the tier rule matters:
the display tier needs an explicit `drawingBufferSize`, and adding a display effect without one fails.

- A `configure()` that returns `displaySize` but omits `drawingBufferSize` gets a drawing buffer the size of
  `displaySize`. Palette resolve still runs, but the display tier is unavailable.
- No `configure()`, or a partial one without `displaySize` (for example only `{ targetFPS: 30 }`), merges with
  `defaultConfig()`, which sets `drawingBufferSize` (`640×480` for `320×240` logical), so the display tier is available.
- `backend: 'software'` disables every effect.

## Pixel-tier effects

### `PixelGlitch` - chunky band shift

<Since symbol="PixelGlitch" />

Per-row horizontal glitch: every Nth row of source palette indices gets a random horizontal shift in index space
(integer texel steps), so output stays on valid palette slots without RGB remapping.

<TypeTable type={{
    intensity: { type: 'number', default: '0', description: 'Glitch strength [0, 1]. Drives band-shift magnitude / probability' },
    bandHeight: { type: 'number', default: '4', description: 'Height of each glitch band in source pixels' },
    seed: { type: 'number', default: '0', description: 'Per-glitch seed; change between bursts to vary the band noise' },
  }} />

### `PixelMosaic` - block down-quantize

<Since symbol="PixelMosaic" />

Replaces each `blockSize x blockSize` group of source pixels with a single sample. Useful for transitions, dream
sequences, and "low-res mode" effects.

<TypeTable type={{
    blockSize: { type: 'number', default: '4', description: 'Side length of each block in pixels' },
  }} />

## Display-tier effects

### `BarrelDistortion` - pincushion curve

<Since symbol="BarrelDistortion" />

`warp(uv) = uv + delta * d2 * curvature`. Operates at output resolution so the curve has enough pixels to express
smoothly - no stepping artifacts on diagonals.

<TypeTable type={{
    curvature: { type: 'number', default: '0.05', description: 'Curve strength. 0.02 flat panel, 0.05 desktop, 0.10 pocket TV' },
  }} />

### `Scanlines` - bright/dark horizontal bands

<Since symbol="Scanlines" />

Gaussian-weighted scanline pattern matched to source pixel rows.

<TypeTable type={{
    amount: { type: 'number', default: '0.55', description: 'Mix factor [0, 1]. 0 disables' },
    strength: { type: 'number', default: '-8', description: 'Negative gaussian falloff; more negative = sharper bands' },
    density: { type: 'number', default: '240', description: 'Cycles per view (set to your logical vertical resolution)' },
  }} />

### `RGBMask` - CRT phosphor mask

<Since symbol="RGBMask" />

Continuous red, green, and blue vertical strips with soft dark gaps between them, simulating an aperture-grille CRT.

<TypeTable type={{
    intensity: { type: 'number', default: '0.18', description: 'Mask brightness mix [0, 1]. 0 hides' },
    size: { type: 'number', default: '6', description: 'Width of one red-green-blue group in output pixels. Gaps fade out below 6 and are gone at 3' },
    border: { type: 'number', default: '0.5', description: 'Darkness of the gaps between strips [0, 1]' },
  }} />

### `Vignette` - edge darkening

<Since symbol="Vignette" />

Smooth radial fade. `pow(edge.x * edge.y, amount)`.

<TypeTable type={{
    amount: { type: 'number', default: '0.35', description: 'Darkening exponent. Higher = stronger / sharper' },
  }} />

### `ChromaticAberration` - RGB channel offset

<Since symbol="ChromaticAberration" />

Red samples left of the fragment, blue samples right. Cheap CRT optics produce a tiny version of this naturally.

<TypeTable type={{
    aberration: { type: 'number', default: '1.0', description: 'Channel offset in source pixels' },
  }} />

### `Flicker` - brightness multiplier

<Since symbol="Flicker" />

The simplest CRT animation knob. `color *= amount`. Demo drives it per-frame.

<TypeTable type={{
    amount: { type: 'number', default: '1.0', description: 'Brightness multiplier. 1 unmodulated' },
  }} />

### `RollLine` - scrolling interference band

<Since symbol="RollLine" />

A horizontal bright stripe slowly scrolls down the screen.

<TypeTable type={{
    amount: { type: 'number', default: '0.1', description: 'Strength of the bright band' },
    speed: { type: 'number', default: '1.0', description: 'Scroll velocity multiplier' },
    time: { type: 'number', default: '0', description: 'Seconds; drive it from BT.timeSeconds each frame so BT.renderAt can seek it' },
  }} />

### `Interference` - per-row analog jitter

<Since symbol="Interference" />

Each row gets a random horizontal offset reseeded each frame.

<TypeTable type={{
    amount: { type: 'number', default: '0.06', description: 'Maximum offset as a UV fraction' },
    time: { type: 'number', default: '0', description: 'Seconds; reseeds each frame. Drive it from BT.timeSeconds so BT.renderAt can seek it' },
  }} />

### `Noise` - additive pseudo-random noise

<Since symbol="Noise" />

Per-pixel film grain. Reseeds each frame from `time`.

<TypeTable type={{
    amount: { type: 'number', default: '0.025', description: 'Noise amplitude as [-amount, +amount] perturbation' },
    time: { type: 'number', default: '0', description: 'Seconds; drive it from BT.timeSeconds so BT.renderAt can seek it' },
  }} />

### `Bloom` - soft phosphor glow

<Since symbol="Bloom" />

Single-pass 5×5 box blur (25 taps) mixed with the original color.

<TypeTable type={{
    spread: { type: 'number', default: '3.0', description: 'Texel offset multiplier for the box-blur kernel' },
    glow: { type: 'number', default: '0.18', description: 'Mix factor between original sample and blurred neighbors' },
  }} />

A future optimization would be a two-pass separable Gaussian (5+5 = 10 taps); I will revisit it when GPU perf tests
demand it.

## Effects on an HDR canvas

With [`isHDREnabled`](api-core.md#hdr-canvas) and a browser that accepts the HDR canvas, the display chain works in
half-float textures, which do not cut colors off at white between passes. On an HDR screen, an effect can therefore push
past white on its own, even where every palette slot is at intensity `1`: `RollLine`, `RGBMask`, and `Noise` all
brighten some pixels, and so does `Flicker` with an `amount` above 1. That fits a CRT look, where the phosphor stripes
and the rolling line are brighter than the picture around them.

On a screen without HDR, the same game can look slightly different from one without the setting when it stacks display
effects such as `crtPipBoy`. Colors are clipped once, at the end, instead of after every pass. Opaque palette colors
without display effects look the same either way.

A custom display effect should not assume its input is between 0 and 1 here. Clamp the sampled color in your shader if
the math needs that range, for example before a `pow()`, since `Noise` can also push a dark color below 0.

Pixel-tier effects work on palette slots, not on colors, so nothing changes for them.

## Presets

Each preset is a function that returns a fresh array of pre-configured effects. Add them in order to the engine via
`BT.effectAdd`.

### `BT.preset.crtPipBoy()`

Recreates the original PipBoy CRT look:
`BarrelDistortion + ChromaticAberration + Interference + RollLine + Scanlines + RGBMask + Noise + Flicker + Bloom`.
Demos that want the full kitchen-sink effect should use this.

<DemoEmbed demo="crt-toggle" title="BLIT386 CRT toggle demo" />

<DemoEmbed demo="logo-lowres" title="BLIT386 logo low-res demo" />

### `BT.preset.amber()`

Amber monochrome PC monitor (think IBM 5151 / Hercules).

### `BT.preset.green()`

Green monochrome PC monitor (think IBM monochrome / VT100).

<Callout title="Monochrome presets are incomplete">

`amber()` and `green()` currently ship as parameter-only sets - the actual amber/green tint quantization is planned but
not yet implemented.

</Callout>

## Writing a custom effect

<Tabs items={['Display tier (FullscreenEffect)', 'Pixel tier (FullscreenPixelEffect)']}>

<Tab value="Display tier (FullscreenEffect)">

<Since symbol="FullscreenEffect" />

Extend `FullscreenEffect` when sampling RGBA at output resolution. Subclasses provide one WGSL fragment shader (`src` +
`sampler`), declare `tier = 'display'`, set `uniformBytes`, and implement `writeUniforms`.

```ts twoslash
import { FullscreenEffect, type Vector2i } from 'blit386';

export class GammaEffect extends FullscreenEffect {
  public readonly tier = 'display' as const;
  public intensity = 1.2;

  protected readonly label = 'GammaEffect';
  protected readonly uniformBytes = 16;
  protected readonly fragmentShader = `
struct Params {
    intensity: f32,
    _pad0: f32,
    _pad1: f32,
    _pad2: f32,
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let c = textureSample(src, samp, in.uv);
    // On an HDR canvas a color can be below 0, where pow() has no valid result.
    return vec4<f32>(pow(max(c.rgb, vec3<f32>(0.0)), vec3<f32>(params.intensity)), c.a);
}`;

  protected writeUniforms(_dt: number, _sourceSize: Vector2i): void {
    const u = this.uniformData;
    if (!u) return;
    u[0] = this.intensity;
    u[1] = u[2] = u[3] = 0;
  }
}
```

Notes

- `FullscreenEffect` subclasses provide `fragmentShader`, `label`, and `uniformBytes` (multiple of 16). Override
  `samplerFilter` (`'linear'` default; many effects keep `'linear'` at display resolution).
- The fragment shader sees `Params`, `src`, `samp` at `@group(0) @binding(0..2)`. The shared vertex stage in
  `src/render/effects/fullscreenVS.ts` is concatenated automatically, giving you
  `VsOut { pos: vec4<f32>, uv: vec2<f32> }`.

</Tab>

<Tab value="Pixel tier (FullscreenPixelEffect)">

<Since symbol="FullscreenPixelEffect" />

Extend `FullscreenPixelEffect` for the logical `r8uint` chain. Provide `fragmentShaderUint` (sample `texture_2d<u32>` at
`@group(0) @binding(1)`, output `vec4<u32>`) and implement `writeUniforms` like display-tier effects. `init` throws for
any chain format other than `r8uint`, and there is no sampler: read texels with `textureLoad`.

- Integer clears use index `0`; treat palette slot `0` as transparent where appropriate.
- For data-dependent control flow that calls `textureSample`, switch to `textureSampleLevel(..., 0.0)` - WGSL forbids
  `textureSample` outside uniform control flow because of mip derivative requirements.
- Reuse the inherited `uniformData` `Float32Array` - never allocate per frame.

</Tab>

</Tabs>

## How the chain works internally

```text
no effects:       scene (r8uint) -> paletteResolve (RGBA @ outputSize) -> swap-chain
pixel only:       scene -> texA -> [px...] -> sceneTex (r8uint) -> paletteResolve -> swap-chain
display only:     scene -> sceneTex -> paletteResolve -> texA' (RGBA) -> [dsp...] -> swap-chain
pixel + display:  scene -> texA -> [px...] -> sceneTex -> paletteResolve -> texA' -> [dsp...] -> swap-chain
```

- Each chain (`pixel` and `display`) lazily allocates its own ping-pong textures `texA` and `texB` only when it has
  effects (pixel targets stay `r8uint`; display targets match the swap-chain RGBA format).
- `PaletteResolveUpscalePass` runs every frame on WebGPU: it resolves indices through the active palette and magnifies
  to `drawingBufferSize` using `outputUpscaleFilter` (`'nearest'` or `'linear'`), even when no display-tier effects are
  registered.
- Frame capture (`BT.captureFrame()`) at the default `size: 'output'` reads the swap-chain texture, so screenshots
  reflect the post-processed output; `size: 'display'` skips display-tier effects.

## Full demos

Two demos put the effect chain to work in a complete scene: the basics demo behind the shared PipBoy CRT chain, with
each effect kept as an object so `update()` can drive its uniforms through a glitch state machine, and a full
CRT-post-processed game.

<DemoEmbed demo="basics-enhanced" title="BLIT386 basics enhanced demo" />

<DemoEmbed demo="snake-game" title="BLIT386 Snake game demo" />

## Attribution

<Accordions>

<Accordion title="Upstream provenance and licenses">

The original `PipBoyEffect` was a WGSL port of
[`pipboy.js`](https://github.com/jimmac/blog.jimmac.eu/blob/main/static/assets/js/pipboy.js), a CRT shader Jakub Steiner
wrote for his blog. It is released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), so it can be
reused freely. `BarrelDistortion`, `Bloom`, `Interference`, `Noise`, `PixelGlitch`, and `RollLine` come from it, and so
does the look of the `crtPipBoy` preset.

Two older shaders show up inside it:

- The hash function and the three-cosine roll line match the
  [Realistic CRT shader](https://godotshaders.com/shader/realistic-crt-shader/) by c64cosmin, also CC0.
- The scanline math behind `Scanlines` comes from Timothy Lottes's public-domain
  [`crt-lottes.glsl`](https://github.com/libretro/glsl-shaders/blob/master/crt/shaders/crt-lottes.glsl).

`RGBMask` was rewritten from scratch in 1.10.2. Before that it closely matched the mask code in
[GM_CRT](https://github.com/XorDev/GM_CRT) by Xor, and I have not found a license for that shader. Do not assume the ISC
license covers `RGBMask` in versions 1.0.3 to 1.10.1.

</Accordion>

</Accordions>

## API history

<ApiAvailability page="guides/post-process-effects" />

<PageChangelog page="guides/post-process-effects" />

## See also

<Cards>
  <Card title="API: Rendering" href="/docs/api/rendering">effectAdd / effectRemove / effectClear and presets.</Card>
  <Card title="API: Core" href="/docs/api/core#resolution-model">Resolution model, requested vs. active backend.</Card>
  <Card title="API: Palette" href="/docs/api/palette">Pixel-tier effects run on palette indices.</Card>
  <Card title="Testing" href="/docs/reference/testing">Visual regression for the effect chain.</Card>
  <Card title="Software Fallback Smoke Matrix" href="/docs/performance/smoke-matrix">Effects unsupported in the software backend.</Card>
</Cards>
