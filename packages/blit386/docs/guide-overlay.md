# Overlay

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/guides/overlay, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

The engine overlay is a screen-space HUD drawn after each demo `render()` when `HardwareSettings.isOverlayEnabled` is
`true` (default). It shows present FPS, target FPS, draw calls, frame timings, active backend, resolution, and demo
title. Demos should not duplicate this text.

Configure-time flags, style objects, and worked examples live in [API: Overlay](api-overlay.md). This guide maps the
internal subsystem and common integration patterns.

## Subsystem layout

```text
src/overlay/
  Overlay.ts              # Orchestrator: sample, toggle, layout plan, delegate draws
  layout/layoutPlan.ts    # Computes Y positions for bars, chart, palette grid, custom rows
  bars/Bars.ts            # Filled bar bands + label text (OverlayBars)
  audio-meter/            # Per-bus level bars + voices/steal/drop readout
  timing-chart/           # Scrolling update/render timing dots + severity/tags
  palette/                # Live swatch grid, hover tooltip, clipboard copy, scroll
  sampling/               # FpsSampler, TimingSampler
  input/Toggle.ts         # Backquote + bottom-left corner toggle
  OverlayToggleIcon.ts    # Bitmap hint icon when body is hidden
```

Palette index usage for the swatch grid is tracked in `src/core/RenderPaletteUsage.ts` (only when the overlay body is
visible and `isOverlayPaletteEnabled` is true).

## Visibility model

| State | What draws |
| --- | --- |
| Body hidden (default) | Optional bottom-left toggle hint icon when `isOverlayToggleHintVisible` |
| Body visible | Title, metrics, optional timing chart, optional palette grid, optional custom rows, footer hint |

Toggle the body at runtime:

- Backquote (`~`) when `isOverlayToggleEnabled` is true
- Primary pointer press in the bottom-left 17×13 px corner

Set `isOverlayVisibleAtStart: true` to show the body on the first frame. Set `isOverlayEnabled: false` to disable the
subsystem entirely (for example release builds or full-screen custom HUD demos). Set
`isOverlayToggleHitDebugVisible: true` to outline the 17×13 toggle hit region while you tune it.

### The `?nooverlay` URL flag

Add the valueless `?nooverlay` flag to the page URL to switch the overlay off for that load, exactly as
`isOverlayEnabled: false` would: no toggle hint, no bar, no toggle input. It is meant for a page that embeds a game it
cannot edit, such as an iframe showcase. An explicit `isOverlayEnabled` from `configure()` wins over the flag, the same
way `isSplashEnabled` wins over `?nosplash` in [Splash](guide-splash.md#the-url-flags).

## Custom rows

Demos may implement optional `overlayRows()` on `IBTDemo`. The engine calls it once per frame after `render()` when the
overlay body is visible. Return a reused array of row objects when possible - avoid allocating new strings every frame.
Rows stack upward from the footer and are not capped: rows that do not fit above the top of the screen are clipped, so
keep the list short.

```ts twoslash
import { type IBTDemo } from 'blit386';
// ---cut---
/** @implements {IBTDemo} */
class Demo {
  readonly #overlayRows = [{ leftText: 'Score: 0' }];
  score = 0;

  overlayRows() {
    this.#overlayRows[0].leftText = `Score: ${this.score}`;
    return this.#overlayRows;
  }
}
```

Each `OverlayRow` supports `leftText`, optional `rightText`, and optional per-row `barPaletteIndex` /
`textPaletteIndex`. Rows stack upward from the footer with 1 px gaps.

### Reading the drawn rows in a dev build

The rows are pixels on a canvas, so a script or an agent cannot read them from the page. Dev builds have
`window.__btOverlayRows` next to `window.BT`, under the same rule: present while the dev server runs the game, absent in
a built game unless `BootstrapOptions.exposeGlobal` turns it on. It is a debugging aid, not part of the `BT` API.

```js
window.__btOverlayRows.read();
// -> [{ side: 'left', text: 'Score: 0', x: 4, y: 211 }]
```

`read()` returns one entry per non-empty label the last frame drew, in the order `overlayRows()` returned the rows (the
first row sits lowest, just above the footer) and the left label before the right, with the position of its top-left
corner in display pixels. It is empty while the overlay body is hidden or when the overlay is off, and the text is what
was drawn, not what your `overlayRows()` array holds afterwards.

<DemoEmbed demo="basics-enhanced" title="BLIT386 basics enhanced demo" />

## Optional bands

| Feature | Configure flag | Notes |
| --- | --- | --- |
| Timing chart | `isOverlayTimingChartEnabled` | Scrolling dots for update/render ms; `BT.assignTag('label')` marks events |
| Palette grid | `isOverlayPaletteEnabled` | Live swatch grid; wheel scroll when rows exceed visible cap (forces capture over the band) |
| GPU diagnostics row | `isOverlayRendererDiagnosticsBarEnabled` | Text row below frame metrics |
| Chart GPU markers | `overlayTimingChartDiagnostics` | `'minimal'` (default when chart on), `'rich'`, or `false` |
| Audio meters | `isOverlayAudioMetersEnabled` | Per-bus (main/music/sfx) level bars plus a voices/steal/drop text readout |

Reserve vertical space in demo layouts: ~42 px top, ~14 px per custom row, timing chart height (default 22 px), audio
meter band height plus a 1 px gap when enabled (14 px default), palette grid height when enabled, and ~13 px footer hint
bar. See [API: Overlay](api-overlay.md) for layout formulas.

## Colors and HUD palette slots

Overlay chrome uses palette indices from `overlayStyle` (defaults: bar/gap 1, text 2). The gap index also fills the
`1px` vertical dividers separating segments within the engine rows (metrics, timing, diagnostics, and the audio meter
readout), so those separators match the row gaps between bands; each divider keeps `7px` of space to the text on both
sides, matching the `7px` text inset from the screen edges. For demos that draw their own HUD text with
`BT.systemPrint`, call `palette.applyHUD(startSlot?)` once at init to fill the six common UI slots (white, background,
label, header, dim, code) and register `hud_*` name aliases. See [API: Palette - applyHUD](api-palette.md#hud-preset)
and [Palette Presets - HUD](guide-palette-presets.md#hud-preset).

```ts twoslash
import { BT, Palette, Vector2i } from 'blit386';
// ---cut---
const palette = Palette.vga();
palette.applyHUD(1); // slots 1-6 + hud_* aliases
BT.paletteSet(palette);

BT.systemPrint(new Vector2i(8, 8), palette.getNamed('hud_label'), 'Custom row');
```

## Present FPS vs. target FPS

- `Target` in the overlay = `BT.targetFPS` (fixed `update()` rate).
- `Present: N FPS` = measured browser refresh cadence (sampled every frame, also while the overlay body is hidden) - not
  the same as target FPS. Gaps of a second or more, such as a background tab, are left out of the reading.

Use `BT.deltaSeconds` / `BT.ticks` for gameplay timing; use present FPS to spot GPU or draw-call bottlenecks.

While `BT.renderAt` holds the loop stopped, there is no frame cadence to measure: present FPS reads the target rate, the
frame, `update()` and `render()` times read `0.0ms`, the counts read 0 and the timing chart is empty, so a seeked frame
captures the same on every run. See [Seeking a frame with renderAt](api-core.md#seeking-a-frame-with-renderat).

## Stable column widths

The present-FPS, timing (`Frame`/`update()`/`render()`), and GPU diagnostics rows pad their numeric fields to a fixed
character width before drawing. Without this, a value's digit count changing between frames (for example `8.3` becoming
`16.7`, or the `update()` step suffix like `x3` appearing only when the fixed-update loop runs a catch-up burst) would
shift every later segment on that row, since segments are drawn left to right based on the previous segment's rendered
width. Padding keeps the `|` dividers and the segments after them in place regardless of how the values change.

## API history

<ApiAvailability page="guides/overlay" />

<PageChangelog page="guides/overlay" />

## See also

<Cards>
  <Card title="API: Overlay" href="/docs/api/overlay">Full configure table, style objects, layout math.</Card>
  <Card title="API: Assets - System Font" href="/docs/api/assets#system-font">BT.systemPrint for demo HUD text.</Card>
  <Card title="API: Palette" href="/docs/api/palette">applyHUD, preset factories, effects.</Card>
  <Card title="Input Guide" href="/docs/guides/input">Pointer slots for corner toggle.</Card>
  <Card title="Palette Presets" href="/docs/guides/palette-presets">Exact HUD slot colors.</Card>
  <Card title="Testing" href="/docs/reference/testing">Overlay unit, integration, and visual tests.</Card>
  <Card title="Deprecation Timeline" href="/docs/reference/deprecations">overlayEnabled to isOverlayEnabled rename.</Card>
</Cards>
