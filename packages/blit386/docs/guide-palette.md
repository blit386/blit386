# Palette

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/guides/palette, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

BLIT386 is palette-first: every visible pixel stores a palette slot index, and final RGB color comes from the active
`Palette`. Changing palette data changes every pixel that references those slots.

This guide covers the end-to-end workflow: setup, indexed sprites, palette offsets, runtime effects, and when to call
`BT.spritesRefresh()`.

For terminology (slot vs. `paletteIndex` vs. `paletteOffset`) and when to call `BT.paletteSet()` vs. mutating
`BT.palette`, see [Palette addressing](api-palette.md#palette-addressing) in the API palette reference.

<Steps>

<Step>

## Create and activate a palette

```ts twoslash
import { BT, Color32, Palette } from 'blit386';

const palette = Palette.c64(); // or new Palette(256)
palette.set(1, new Color32(20, 30, 40, 255)); // custom background slot
BT.paletteSet(palette);
```

Key rules:

- Slot `0` is always transparent.
- Any slot whose color has alpha `0` is also transparent: primitives, sprites, and bitmap text skip that pixel on both
  backends.
- Valid sizes are `2, 4, 16, 32, 64, 128, 256`.
- `BT.paletteSet()` activates a palette before the first draw (or when swapping to another `Palette` instance).
- After activation, edit colors with `BT.palette.set(...)`; you do not need to call `paletteSet()` again for value-only
  changes (see [Palette addressing](api-palette.md#palette-addressing)).

<DemoEmbed demo="colors" title="BLIT386 colors demo" />

</Step>

<Step>

## Draw using absolute palette indices

Primitive and clear APIs take an absolute `paletteIndex` (the exact slot written to the framebuffer), not direct RGBA
values. See [Palette addressing](api-palette.md#palette-addressing).

```ts twoslash
import { BT, Rect2i, Vector2i } from 'blit386';
const rect = new Rect2i(0, 0, 320, 240);
const start = new Vector2i(0, 0);
const end = new Vector2i(100, 100);
// ---cut---
BT.clear(1); // absolute paletteIndex 1
BT.drawRectFill(rect, 6); // absolute paletteIndex 6
BT.drawLine(start, end, 12); // absolute paletteIndex 12
```

When slot `6` changes in the active palette, every pixel drawn with absolute index `6` changes automatically.

</Step>

<Step>

## Index sprites (preferred and manual flows)

<Tabs items={['Preferred: loadIndexed', 'Manual: low-level']}>

<Tab value="Preferred: loadIndexed">

Use this when loading sprites for normal game/demo work.

```ts twoslash
import { BT, Palette, SpriteSheet, Vector2i } from 'blit386';
const palette = new Palette(256);
const pos = new Vector2i(0, 0);
// ---cut---
const indexed = await SpriteSheet.loadIndexed('sprites/hero.png', palette, 32, { sort: 'luminance' });
BT.paletteSet(palette);
BT.drawSprite(indexed.sheet, indexed.srcRect, pos);
```

What it does:

1. Extracts image colors
2. Registers them into the palette at `startSlot`
3. Loads the sheet
4. Converts source pixels to palette indices

</Tab>

<Tab value="Manual: low-level">

Use this when you need custom slot planning across multiple images.

```ts twoslash
import { BT, Palette, SpriteSheet } from 'blit386';
const palette = new Palette(256);
// ---cut---
await SpriteSheet.loadColorsIntoPalette('sprites/hero.png', palette, 32);
const sheet = await SpriteSheet.load('sprites/hero.png');
sheet.indexize(palette);
BT.paletteSet(palette);
```

</Tab>

</Tabs>

</Step>

<Step>

## Per-draw palette offsets (zero-cost color variants)

`BT.drawSprite(..., paletteOffset)` adds a shift to each stored sprite index before lookup (not an absolute slot). See
[Palette addressing](api-palette.md#palette-addressing).

```ts twoslash
import { BT, Rect2i, SpriteSheet, Vector2i } from 'blit386';
declare const heroSheet: SpriteSheet;
const heroSrc = new Rect2i(0, 0, 32, 32);
const leftTeamPos = new Vector2i(0, 0);
const rightTeamPos = new Vector2i(100, 0);
// ---cut---
BT.drawSprite(heroSheet, heroSrc, leftTeamPos, 0); // base range
BT.drawSprite(heroSheet, heroSrc, rightTeamPos, 16); // same art, shifted color range
```

Use this for:

- Team colors
- Seasonal variants
- Damage-state tint sets
- Faction/UI themes

No duplicate textures required.

A sprite pixel whose stored index plus offset lands past the end of the palette is skipped (drawn transparent), so keep
each shifted range inside `palette.size`.

</Step>

<Step>

## Runtime palette effects

Palette effects mutate slots over time. They advance once per fixed update, right after your `update()`, on the tick
clock (`BT.ticks * 1000 / BT.targetFPS`) rather than on wall time, so they follow the fixed-step loop, not the display's
refresh rate, and a [`BT.renderAt`](api-core.md#seeking-a-frame-with-renderat) seek reproduces them exactly. An effect's
time counts from the moment it was added, `BT.ticksReset()` pauses effects for one update instead of running them
backwards, and a palette write made in `render()` lands after that frame's effects, not before them.

```ts twoslash
import { BT, Color32, Palette } from 'blit386';
const nightPalette = Palette.vga();
const dangerPalette = Palette.vga();
// ---cut---
// Cycling: water/lava/plasma
BT.paletteCycle(240, 248, 4);

// Full-palette fade
BT.paletteFade(nightPalette, 2000, 'ease-in-out');

// Full-palette fade shaped like an iris pull
BT.paletteFadeExposure(nightPalette, 2000);

// Range-only fade
BT.paletteFadeRange(32, 63, dangerPalette, 400, 'ease-out');

// Temporary flash (slot 0 transparency preserved)
BT.paletteFlash(Color32.white, 120);

// Instant swap
BT.paletteSwap(10, 11);

// Cancel running effects
BT.paletteClearEffects();
```

<DemoEmbed demo="flurry" title="BLIT386 Flurry demo" />

### Exposure fades vs. crossfades

`paletteFade` interpolates the encoded 8-bit values a palette stores. That is precisely what a post-production crossfade
does: every color drops by the same proportion, the whole way, and the image sags uniformly into a muddy gray-black. A
camera does not behave that way. Closing an iris multiplies light, and only then does the sensor encode it, so the image
holds its brightness and then collapses near the end.

`paletteFadeExposure` works in that same linear light: it interpolates each entry's RGB between its starting color and
its target there, rather than in the encoded values. Fading up from black or down to black - the case a cinematic fade
almost always is - that interpolation reduces to scaling light up or down, exactly as an iris does. (That is for slots
whose [HDR intensity](api-palette.md#hdr-intensity) does not change during the fade.)

Worth recording so nobody re-derives it wrong later: fading in linear light does not by itself make highlights linger
relative to shadows. sRGB is close to a pure power curve, and a power curve is scale-invariant - multiplying linear
light by `k` multiplies every encoded value by roughly the same factor. You get a better-shaped curve, not a
differential between white and dark gray.

On real film that differential comes from headroom. A practical lamp in frame can sit far above diffuse white in linear
scene terms, so stopping down two stops leaves it still clipping at pure white while everything else has visibly
dropped. An authored palette color has no headroom: 255 is the ceiling, and a slot's HDR intensity does not change the
fade's schedule. So `paletteFadeExposure` approximates it by offsetting each entry's schedule by its luminance - bright
entries start rising earlier and finish falling later, dark entries start late and crush early. That is the toe and
shoulder behavior, with one knob (`highlightLead`).

Every entry still reaches the target exactly at the end, so nothing drifts and no color is left one step off after the
fade lands.

<Callout type="warn" title="A palette fade is per-index, not per-pixel">

The schedule offset comes from a palette entry's own luminance, so a dark object sitting in a bright scene fades on the
dark schedule regardless of what surrounds it - the engine only knows its palette slot, and real exposure has no such
notion. For a fade up from black or down to black this reads correctly. In a busier scene, look at the result before
committing to it, or fall back to `paletteFade`.

</Callout>

</Step>

<Step>

## Layout swap vs. value swap

<Callout type="warn" title="This distinction is critical">

Refresh sprites only when slot positions change, never when only slot values change. Refreshing after a value-only
change is wasteful and can fail reindexing if the original RGBA is gone.

</Callout>

### Value swap (no sprite refresh)

If slot numbers stay the same and only RGB values change, do not refresh sprites.

Examples:

- Day/night tinting by editing slot colors
- Palette cycling/fade/flash effects
- Theme tweaks in place

### Layout swap (refresh required)

If the same colors move to different slot indices, call:

```ts twoslash
import { BT, Palette } from 'blit386';
const newLayoutPalette = Palette.vga();
// ---cut---
BT.paletteSet(newLayoutPalette);
BT.spritesRefresh();
```

Why: sprite textures store indices. If your palette layout changes, old indices point to wrong colors until re-indexed.

`BT.spritesRefresh()` re-maps every sheet you indexized with `sheet.indexize()` or `SpriteSheet.loadIndexed`, including
sheets you have not drawn yet, such as a boss sheet loaded in `init()` for a later level. Call `sheet.destroy()` on a
sheet you no longer need so the next refresh skips it.

</Step>

<Step>

## Choosing intensities

On an HDR screen, a palette slot can be brighter than white. Turn on [`isHDREnabled`](api-core.md#hdr-canvas) in
`configure()`, then give the slots that should glow an [intensity](api-palette.md#hdr-intensity):

```ts twoslash
import { BT, Color32 } from 'blit386';
// ---cut---
BT.palette.set(20, Color32.white);
BT.palette.setIntensity(20, 8); // spark core

BT.palette.set(21, new Color32(255, 120, 40));
BT.palette.setIntensity(21, 2.5); // orange glow around it
```

Start from these values and adjust by eye on a real HDR screen:

| Slot used for | Intensity |
| --- | --- |
| Background, sprites, text, HUD | `1` (leave it alone) |
| Colored glows: shots, neon, lava | around `2` to `3` |
| Small white cores: sparks, laser centers | `8` or more |

White can go high because it cannot change hue. A color can. A screen has a limit to how far past white it can go, its
headroom, and past that limit red, green and blue each stop on their own. In a strongly boosted orange, red stops first
while green keeps rising, so the orange drifts toward yellow.

You cannot look up the right maximum. Headroom depends on the screen and on its current brightness setting, and a
browser does not tell the game how much there is. `BT.isHDRActive` being `true` does not guarantee any visible headroom
either.

A fade ends at the target palette's intensities, and a new palette has `1` in every slot. Call `setIntensity()` on the
target too, or make the target from the current palette with `clone()`, or the glow fades away.

<Callout type="warn" title="The game must look right without HDR">

Many players have no HDR screen, and some browsers refuse the HDR canvas. They see the authored colors, and so does
every screenshot. Pick colors that work on their own, then add intensity as an extra. Never make it the only sign of
something the player needs to notice.

</Callout>

</Step>

<Step>

## Practical palette-first patterns

- Cycling water: reserve 8 contiguous slots and run `paletteCycle`.
- Damage flash: trigger `paletteFlash(Color32.white, durationMs)`.
- Day/night: prebuild day/night palettes and use `paletteFade`.
- Title-card open: fade up from black with `paletteFadeExposure` so the highlights arrive first.
- HUD stability: reserve a dedicated slot range and avoid cycling over it.
- Variant economy: organize palette in fixed ranges and use sprite offsets instead of duplicate art.

</Step>

<Step>

## Performance notes

Palette-first rendering minimizes color-update cost:

- Color changes are palette writes, not full scene texture rewrites.
- Sprite textures are indexed (one byte per pixel) rather than four-channel RGBA storage.
- Primitive and sprite draws reuse compact index-based pipelines.

For the benchmark and local comparison workflow, see [Performance Testing](performance-testing.md).

</Step>

</Steps>

## API history

<ApiAvailability page="guides/palette" />

<PageChangelog page="guides/palette" />

## See also

<Cards>
  <Card title="API: Palette" href="/docs/api/palette">API reference for palette methods and effect calls.</Card>
  <Card title="API: Assets" href="/docs/api/assets">SpriteSheet.loadIndexed, fonts, and asset flow.</Card>
  <Card title="API: Rendering" href="/docs/api/rendering">Sprite offset semantics and draw APIs.</Card>
  <Card title="Palette Presets" href="/docs/guides/palette-presets">Exact built-in palette color data.</Card>
  <Card title="Testing" href="/docs/reference/testing">Palette testing patterns and visual regression.</Card>
  <Card title="Post-Process Effects" href="/docs/guides/post-process-effects">Pixel-tier effects on palette indices.</Card>
  <Card title="Performance Best Practices" href="/docs/performance/best-practices">Palette-offset performance patterns.</Card>
</Cards>
