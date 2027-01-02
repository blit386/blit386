# Palette

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/api/palette, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

Palette setup, built-in presets, HUD preset, serialization, and palette effects.

The palette is the single color authority for all rendering. Index `0` is always transparent and is never drawn. Set an
active palette with `BT.paletteSet()` before any draw calls. Valid sizes: `2, 4, 16, 32, 64, 128, 256`.

## Palette addressing

A palette is a fixed-size table of color slots (positions `0` through `size - 1`). Docs and APIs use three related
terms; they are not interchangeable.

| Term | Role | Typical APIs |
| --- | --- | --- |
| slot | Prose name for a position in the palette table | `palette.set()`, `palette.get()`, `applyHUD()`, effects |
| `paletteIndex` | Absolute slot number written to the framebuffer | `BT.clear`, primitives, `BT.systemPrint` |
| `paletteOffset` | Per-draw shift added to each stored texel index before lookup | `BT.drawSprite`, `BT.printFont` |

Slot and `paletteIndex` mean the same integer: which entry in the active palette a pixel uses. Parameter names use
`paletteIndex` on draw calls; guides may say "slot" when reserving ranges or editing colors with `palette.set()`.

### Absolute index

The draw call picks the slot directly. Slot `0` stays transparent (not drawn).

```ts twoslash
import { BT, Rect2i, Vector2i } from 'blit386';
const rect = new Rect2i(0, 0, 320, 240);
const pos = new Vector2i(0, 0);
// ---cut---
BT.drawRectFill(rect, 6); // every pixel uses palette slot 6 (absolute)
BT.systemPrint(pos, 3, 'Score'); // glyphs use absolute slot 3
```

### Per-draw offset

Indexed sprites and bitmap fonts store small indices in the texture (starting at `1`; stored `0` is transparent). At
draw time each pixel looks up `palette[storedIndex + paletteOffset]` on both backends.

```ts twoslash
import { BT, Rect2i, SpriteSheet, Vector2i } from 'blit386';
declare const sheet: SpriteSheet;
const src = new Rect2i(0, 0, 32, 32);
const pos = new Vector2i(0, 0);
// ---cut---
BT.drawSprite(sheet, src, pos, 0); // stored 1 → palette[1], stored 2 → palette[2]
BT.drawSprite(sheet, src, pos, 16); // stored 1 → palette[17], stored 2 → palette[18]
```

Use offsets for team colors, tints, and variants without duplicating art. Past the end of the palette the pixel is
skipped (transparent) on both backends, so keep each shifted range inside `palette.size`.

### Active palette

| Action | Use |
| --- | --- |
| First activation or swap to a different `Palette` instance | `BT.paletteSet(palette)` |
| Edit colors on the current active palette | `BT.palette.set(slot, color)` - live reference, no second `paletteSet()` needed |
| Read the active palette | `BT.palette` (throws if none set) |

`BT.palette` returns the same object the engine draws with. Mutating slots updates colors on the next frame. Call
`BT.paletteSet()` again only when replacing the whole palette object (for example a prebuilt day vs. night palette), or
after a layout swap when colors moved to different slot numbers (then also call `BT.spritesRefresh()`, which re-maps
every indexized sheet, drawn yet or not, until `sheet.destroy()` removes it). See
[Layout swap vs. value swap](guide-palette.md#layout-swap-vs-value-swap).

## Palette setup

<Since symbol="Palette" />
<Since symbol="BT.paletteCreate" />
<Since symbol="BT.paletteSet" />
<Since symbol="BT.palette" />

```ts twoslash
import { BT, Color32, Palette } from 'blit386';
// ---cut---
// Create
const palette = new Palette(256);
// const palette2 = BT.paletteCreate(256); // equivalent BT-namespace shorthand

// Set and get colors (slot = absolute palette index; see Palette addressing above)
palette.set(1, new Color32(255, 0, 0, 255)); // red at absolute slot 1
palette.get(1); // → Color32 (defensive copy)
palette.getRef(1); // → Color32 (live reference - do not store)

// Activate for rendering
BT.paletteSet(palette);
BT.palette; // → active Palette; throws if none set
```

## Built-in presets

Each preset returns a fully populated `Palette` instance.

```ts twoslash
import { Palette } from 'blit386';
// ---cut---
Palette.vga(); // VGA-style 256-color (xterm-256 layout)
Palette.cga(); // CGA 16-color, no drawable black
Palette.c64(); // Commodore 64 16-color, no drawable black
Palette.gameboy(); // Game Boy, 3 drawable shades (slot 0 is transparent)
Palette.pico8(); // PICO-8 16-color, no drawable black
Palette.nes(); // NES 64-color
```

<DemoEmbed demo="palette-presets" title="BLIT386 palette presets demo" />

## HUD preset

Fills six consecutive UI-purpose slots into an existing palette and registers `hud_*` name aliases.

```ts twoslash
import { BT, Palette } from 'blit386';
const palette = new Palette(256);
// ---cut---
palette.applyHUD(); // fills slots 1-6 (default startSlot = 1)
palette.applyHUD(10); // fills slots 10-15
BT.paletteSet(palette);
```

The six slots in order, by alias:

| Alias | Purpose |
| --- | --- |
| `hud_white` | Foreground / label text |
| `hud_bg` | Panel background |
| `hud_label` | Secondary label |
| `hud_header` | Header / title text |
| `hud_dim` | Dimmed / inactive text |
| `hud_code` | Code / monospace text |

Override individual slots after `applyHUD()`:

```ts twoslash
import { BT, Color32, Palette } from 'blit386';
const palette = new Palette(256);
// ---cut---
palette.applyHUD(1);
palette.set(2, new Color32(20, 16, 32)); // override hud_bg
BT.paletteSet(palette);
```

## Fill a block of slots

Writes a transformed color into one contiguous block of slots, replacing a hand-written `for` loop of `palette.set()`
calls. Returns the next free slot so multiple blocks can be chained without recomputing offsets.

```ts twoslash
import { Color32, Palette } from 'blit386';
const palette = new Palette(256);
const baseColors = [new Color32(200, 60, 40), new Color32(180, 140, 60), new Color32(90, 90, 200)];
// ---cut---
// Write a "fire" variant of baseColors starting at slot 20, one call instead of a loop.
const next = palette.fillBlock(20, baseColors, (color) => new Color32(Math.min(255, color.r + 80), color.g, color.b));

// next is 20 + baseColors.length - chain a second block right after the first.
palette.fillBlock(next, baseColors, (color) => new Color32(color.r, color.g, Math.min(255, color.b + 80)));
```

## Named slot aliases

```ts twoslash
import { Palette } from 'blit386';
const palette = new Palette(256);
// ---cut---
palette.setNamed('player', 3); // alias 'player' → slot 3
palette.getNamed('player'); // → 3 (the slot index)
palette.getNamedColor('player'); // → Color32 at that slot
```

`hud_*` aliases are registered automatically by `applyHUD()`.

## HDR intensity

`palette.setIntensity(slot, value)` makes a slot brighter than white on an HDR screen. The number multiplies light, not
the stored color value: a slot at intensity `4` gives off four times the light of its authored color.

It only shows in a game that turns on [`isHDREnabled`](api-core.md#hdr-canvas), on WebGPU, in a browser that accepts an
HDR canvas, on an HDR screen. Everywhere else the slot shows its authored color, so the game has to look right without
it. [Choosing intensities](guide-palette.md#choosing-intensities) in the palette guide has advice on values.

```ts twoslash
import { BT, Color32, type HardwareSettings, type IBTDemo, Palette } from 'blit386';

class Game implements IBTDemo {
  configure(): Partial<HardwareSettings> {
    return { isHDREnabled: true };
  }

  async init(): Promise<boolean> {
    const palette = new Palette(16);

    palette.set(1, Color32.white);
    palette.setIntensity(1, 8); // the white core of a laser shot
    palette.set(2, new Color32(255, 120, 40));
    palette.setIntensity(2, 2.5); // its orange glow
    palette.getIntensity(2); // → 2.5; a slot you never set returns 1

    BT.paletteSet(palette);

    return true;
  }

  update(): void {}
  render(): void {}
}
```

Rules:

- The value is a number from `1` to `100`. The default is `1`, the authored color. Anything else throws a `RangeError`.
  To make a color darker, change the color.
- Slot `0` is always transparent, so it accepts only `1`.
- Intensity belongs to the slot, not to the color. `palette.set()`, `fillBlock()` and `applyHUD()` change the color and
  keep the intensity the slot already has.
- Alpha is never boosted.
- The engine picks up a changed intensity on the next frame, as it does a changed color.

What the other palette operations do with it:

| Operation | Intensity |
| --- | --- |
| `clone()`, `copyFrom()` | Copied with the colors. Slots past the end of a smaller source go back to `1` |
| `toJSON()`, `Palette.fromJSON()` | Saved as an `intensities` list, left out when every slot is at `1`. Loading applies the same range check |
| `toUint8Array()`, `Palette.fromUint8Array()` | Not stored; every slot comes back at `1` |
| `toFloat32Array()`, `toFloat32ArrayInto(out)` | Not applied. `toFloat32ArrayInto(out, true)` applies it, so red, green and blue can go above 1 |
| `findColor()` | Ignored; only the color is compared |
| `BT.paletteCycle`, `BT.paletteSwap` | Moves with the color |
| `BT.paletteFade`, `BT.paletteFadeRange`, `BT.paletteFadeExposure` | Fades to the target slot's intensity along with the color |
| `BT.paletteFlash` | `1` in every slot during the flash, so the screen is one flat color; the saved values return with the colors |

## Serialization

<Since symbol="PaletteJSON" />

`palette.toJSON()` returns a `PaletteJSON`, the plain object `Palette.fromJSON` reads back.

```ts twoslash
import { Color32, Palette } from 'blit386';
const palette = new Palette(256);
declare const out: Float32Array;
declare const color: Color32;
// ---cut---
// JSON round-trip (preserves colors, intensities, and named aliases)
const json = palette.toJSON();
const restored = Palette.fromJSON(json);

// Raw byte arrays (RGB triplets, no alpha channel)
const bytes = palette.toUint8Array(); // Uint8Array, 3 bytes per slot
const floats = palette.toFloat32Array(); // Float32Array, 4 floats per slot (RGBA 0..1)
palette.toFloat32ArrayInto(out); // zero-allocation variant into existing buffer
const p1 = Palette.fromUint8Array(bytes); // auto-detect size
const p2 = Palette.fromUint8Array(bytes, 16); // explicit size

// Clone
const copy = palette.clone();

// Search
const slot = palette.findColor(color); // → index, or -1 if not found
```

## Palette effects

<Since symbol="BT.paletteCycle" />
<Since symbol="BT.paletteFade" />
<Since symbol="BT.paletteFadeExposure" />
<Since symbol="BT.paletteFadeRange" />
<Since symbol="BT.paletteFlash" />
<Since symbol="BT.paletteSwap" />
<Since symbol="BT.paletteClearEffects" />

Animated effects run automatically once per fixed update, right after your `update()`, on the tick clock - so they keep
the same pace at any refresh rate, and `BT.renderAt` reproduces them exactly. Multiple effects can run simultaneously on
different palette ranges and will not conflict. The public `Palette.isDirty` getter reflects whether slots changed since
the last GPU upload - effects set this flag; no polling needed.

Ranges for `BT.paletteCycle` and `BT.paletteFadeRange`, and both indices for `BT.paletteSwap`, start at slot 1, because
slot 0 is always transparent and can't be changed. A range that includes slot 0, or an `end` at or past the palette
size, throws at the call, and `paletteCycle` needs a palette set first, like the fade effects. `BT.paletteFlash` throws
at the call when its color is not a `Color32` (`null`, `undefined`, or a color name string).

Every effect also handles the slots' [HDR intensity](#hdr-intensity): cycling and swapping move it, fades fade it, and a
flash resets it until the colors return.

```ts twoslash
import { BT, Color32, Palette } from 'blit386';
declare const start: number;
declare const end: number;
declare const speed: number;
const targetPalette = Palette.vga();
declare const durationMs: number;
declare const indexA: number;
declare const indexB: number;
// ---cut---
// Cycle a range of slots (water, fire, plasma)
BT.paletteCycle(start, end, speed);
// speed: steps/second, positive = forward, negative = backward

// Fade entire palette toward a target
BT.paletteFade(targetPalette, durationMs);
BT.paletteFade(targetPalette, durationMs, 'ease-in-out');

// Fade the whole palette like an iris pull rather than a crossfade
BT.paletteFadeExposure(targetPalette, durationMs);
BT.paletteFadeExposure(targetPalette, durationMs, { highlightLead: 0.2, easing: 'ease-out' });

// Fade a sub-range only
BT.paletteFadeRange(start, end, targetPalette, durationMs);
BT.paletteFadeRange(start, end, targetPalette, durationMs, 'ease-out');

// Flash all non-zero slots to a color then restore (lightning, damage)
BT.paletteFlash(Color32.white, 200); // 200 ms

// Instant swap of two slots
BT.paletteSwap(indexA, indexB);

// Cancel all active effects (palette stays at its current state)
BT.paletteClearEffects();
```

<DemoEmbed demo="palette-cycling" title="BLIT386 palette cycling demo" />

<DemoEmbed demo="palette-fade" title="BLIT386 palette fade and flash demo" />

<DemoEmbed demo="palette-swap" title="BLIT386 palette swap demo" />

<DemoEmbed demo="palette-animation" title="BLIT386 palette animation demo" />

### Exposure fade

<Since symbol="ExposureFadeOptions" />

`BT.paletteFade` interpolates encoded color values, which is what a post-production crossfade does: every entry drops by
the same proportion for the whole fade, and the image sags uniformly into a muddy gray. `BT.paletteFadeExposure`
interpolates each RGB channel in linear light instead, and gives each entry a timing offset derived from its luminance,
so bright entries come up first and hold on longest while dark entries arrive late and crush early. Both fades start and
end in the same place; only the middle differs.

Fading up from black or down to black - the usual case - interpolating in linear light is exactly scaling light up or
down, which is what closing an iris does. That holds for every slot whose [HDR intensity](#hdr-intensity) is the same at
both ends. If the intensity also changes, the light follows both changes at once. To keep the two ends equal, build the
black palette with `clone()` and set every slot from `1` up to black: `set()` keeps each slot's intensity.

`highlightLead` is the single knob. At `0` every entry runs on one schedule and you get a plain linear-light fade; the
default `0.5` reads as a cinematic iris pull.

Slots past the end of the target palette are left alone, so passing a smaller target scopes the fade to its own slots
and leaves the rest of the palette free for another effect.

<TypeTable type={{
    highlightLead: {
      type: 'number',
      default: '0.5',
      description: 'How far ahead of the schedule a fully lit entry runs, 0-1. Clamped; NaN throws; 0 is a uniform linear-light fade.',
    },
    easing: {
      type: 'EasingFunction',
      default: "'linear'",
      description: 'Easing curve applied to the global schedule.',
    },
  }} />

```ts twoslash
import { BT, Palette } from 'blit386';
const gamePalette = Palette.vga();
const blackPalette = Palette.vga();
// ---cut---
// Cinematic fade up from black
BT.paletteFadeExposure(gamePalette, 1500);

// Softer differential between highlights and shadows
BT.paletteFadeExposure(gamePalette, 1500, { highlightLead: 0.2 });

// Fade out - the same curve mirrored, highlights linger
BT.paletteFadeExposure(blackPalette, 1000, { easing: 'ease-in-out' });
```

<DemoEmbed demo="palette-exposure-fade" title="BLIT386 exposure fade demo" />

<Callout type="warn" title="Per-index, not per-pixel">

A palette fade acts on color indices, not pixels. A dark object sitting in a bright scene fades on the dark schedule
regardless of what surrounds it, because the engine only knows its palette slot - real exposure has no such notion. For
a fade up from black or down to black this reads correctly; in a busier scene, check the result before shipping it.

</Callout>

## Easing functions

Used by `paletteFade`, `paletteFadeRange`, and `paletteFadeExposure`. Type: `EasingFunction`. Common values:

| Value | Curve |
| --- | --- |
| `'linear'` | Constant rate (default when omitted) |
| `'ease-in'` | Quadratic slow start, fast end |
| `'ease-out'` | Quadratic fast start, slow end |
| `'ease-in-out'` | Quadratic slow start and end |

The full curve list (sine, cubic, bounce, and more) and the `interpolate` helper live in [API: Easing](api-easing.md).

<Callout title="Timing">

Effects advance once per fixed update, right after `demo.update()`, and never during `demo.render()`. Your draw calls
therefore see one consistent palette for the whole frame, and the renderer uploads it once at the end of the frame. An
effect's clock starts when it is added, not at tick 0, and `BT.ticksReset()` pauses effects for one update instead of
running them backwards. A `'start'` seek with `BT.renderAt` clears all effects before it replays `init()`.

Effects that auto-remove (fade, flash) clean up when their duration elapses. `paletteCycle` runs indefinitely until
`paletteClearEffects()` is called.

</Callout>

## API history

<ApiAvailability page="api/palette" />

<PageChangelog page="api/palette" />

## See also

<Cards>
  <Card title="API: Core" href="/docs/api/core">Bootstrap, init, game loop, core types.</Card>
  <Card title="API: Rendering" href="/docs/api/rendering">Primitives, sprites, text, post-process.</Card>
  <Card title="API: Assets" href="/docs/api/assets">Sprite sheets, bitmap fonts, asset loading.</Card>
  <Card title="Palette Guide" href="/docs/guides/palette">End-to-end workflow; links to palette addressing.</Card>
  <Card title="Palette Presets" href="/docs/guides/palette-presets">Exact built-in palette and HUD color data.</Card>
  <Card title="Testing" href="/docs/reference/testing">Test tiers and palette testing patterns.</Card>
  <Card title="Post-Process Effects" href="/docs/guides/post-process-effects">Pixel-tier effects on palette indices.</Card>
  <Card title="Overlay Guide" href="/docs/guides/overlay">applyHUD and HUD slot colors.</Card>
</Cards>
