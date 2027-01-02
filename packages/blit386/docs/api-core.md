# Core

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/api/core, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

Bootstrap, initialization, and default configuration: how a BLIT386 game starts, and which engine defaults you can
override with configure().

The rest of the core API surface lives in dedicated pages: [Overlay](api-overlay.md) (HUD configure flags and style),
[Game Loop](api-game-loop.md) (tick timing, `Timer`, and the `BT.renderAlpha` render-interpolation factor),
[Camera](api-camera.md), [Easing](api-easing.md), [Core Types](api-core-types.md) (`Vector2i`, `Rect2i`, `Color32`),
[Audio](api-audio.md) (bus volume, mute, unlock state), and [Browser Support](api-browser-support.md).

<Callout title="Starting a new project?">
  The quickest path is the scaffolder: `npm create blit386@latest my-game` (works with npm, pnpm, yarn, or bun).
  It generates a ready-to-run Vite project with the engine installed, a starter game, and local docs.
  See [create-blit386](https://github.com/blit386/blit386/tree/main/packages/create-blit386). The rest of this page
  documents the `bootstrap()`
  API for hand-wired or existing projects.
</Callout>

## Bootstrap

<Since symbol="bootstrap" />
<Since symbol="BootstrapOptions" />
<Since symbol="IBTDemo" />
<Since symbol="DemoConstructor" />

The `bootstrap()` function is the recommended entry point. It handles DOM ready, canvas lookup, backend selection
(WebGPU or software fallback), and error display automatically. It returns a `Promise<boolean>`: `true` on a successful
cold start or hot swap, `false` when init fails or a second call is rejected without a hot-reload context.

Your game is a class implementing `IBTDemo` (`init`, `update`, `render`, and the optional hooks). `bootstrap()` takes
the class itself, typed `DemoConstructor`, and constructs it once the engine is up. Every hook in one place:

<TypeTable type={{
    configure: { type: '() => Partial<HardwareSettings>', description: 'Optional. Display size, backend, target FPS, overlay, and the other hardware settings; omitted fields keep the engine defaults, unless you return `displaySize` - then optional fields you omit, such as `drawingBufferSize`, stay unset' },
    init: { type: '() => Promise<boolean>', required: true, description: 'Called once after the backend is up. Load assets and set the palette; resolve false to abort' },
    update: { type: '() => void', required: true, description: 'Fixed-timestep simulation at targetFPS: zero or more calls per rendered frame. Read input edges here' },
    render: { type: '() => void', required: true, description: 'Once per animation frame. Issue every draw call here' },
    overlayRows: { type: '() => readonly OverlayRow[] | undefined', description: 'Optional. Extra overlay bars, read after render() while the overlay body is visible' },
    testState: { type: '() => unknown', description: 'Optional. Plain-JSON game state for automated play-testing, read on demand through BT.testState(); never called by the loop' },
    onOrientationChange: { type: '(type: string) => void', description: 'Optional. Called when screen.orientation changes, after a successful init()' },
    onReducedMotionChange: { type: '(prefersReduced: boolean) => void', description: 'Optional. Called when prefers-reduced-motion changes, after a successful init()' },
    onDisplayResize: { type: '(size: Vector2i) => void', description: 'Optional. Called when the responsive display mode changes the logical size; never at start. See Responsive display below' },
    onHotReload: { type: '(context: HotReloadContext) => void', description: 'Optional, dev server only. Called after a hot reload swaps in new code; see below' },
  }} />

```ts twoslash
import { bootstrap, type IBTDemo, type BootstrapOptions } from 'blit386';
declare const MyDemo: new () => IBTDemo;
declare function trackError(err: Error): void;
// ---cut---
// One-liner - canvas id defaults to 'blit386-canvas', container to 'canvas-container'
const started = await bootstrap(MyDemo);

// With options
await bootstrap(MyDemo, {
  canvasID: 'my-canvas',
  containerID: 'error-wrapper',
  onSuccess: () => console.log('started'),
  onError: (err) => trackError(err),
  isWaitingForDOMReady: true, // default true; set false in Electron after DOMContentLoaded
  exposeGlobal: undefined, // default: BT.isDevMode - window.BT for console debugging
});
```

`BootstrapOptions` fields:

<TypeTable type={{
    canvasID: { type: 'string', default: "'blit386-canvas'", description: 'Canvas element id' },
    containerID: { type: 'string', default: "'canvas-container'", description: 'Container id for error display' },
    onSuccess: { type: '() => void', description: 'Called after successful init; if it throws synchronously, the error is logged and the game keeps running' },
    onError: { type: '(error: Error) => void', description: 'Called on any init failure' },
    isWaitingForDOMReady: { type: 'boolean', default: 'true', description: 'Wait for DOMContentLoaded' },
    exposeGlobal: { type: 'boolean', default: 'BT.isDevMode', description: 'Assign BT to window.BT for console debugging' },
  }} />

`exposeGlobal` lets you debug from the browser console (`window.BT.captureFrame()`). Unset, it follows `BT.isDevMode` -
on in development, off in a consumer's production build. Set `true` to force it on in release too, or `false` to disable
it even in development. The assignment only runs when a `window` is actually present, so importing the engine in Node or
another non-browser context never throws.

Manual utilities (for custom initialization flows):

<Since symbol="getCanvas" />
<Since symbol="displayError" />
<Since symbol="ErrorContent" />

```ts twoslash
import { displayError, getCanvas } from 'blit386';

const canvas = getCanvas('my-canvas'); // returns null on missing element
displayError('Init Failed', 'WebGPU unavailable.', 'my-container');
```

The second argument is an `ErrorContent`: a plain string, or `{ text, code }` to show a code snippet under the text.
`displayError` pins its panel to the top of the page and leaves the canvas in the container, replaces its own previous
panel, and logs each message once with `console.error`. Showing the same message again does nothing, so it is safe to
call from a frame loop.

The engine uses the same panel for its own runtime errors, such as a draw call with a bad palette index or a draw call
made before the engine is ready. Those never stop the game and never throw: dev builds show the panel in the
`bootstrap()` container, release builds only log, and each distinct message appears once. A successful
[hot reload](guide-hot-reload.md) removes the panel; if the error is still there, its next call shows it again.

- `bootstrap()` applies canvas layout CSS custom properties via `CanvasLayoutStyles` (logical size, CSS cap, pixelated
  scaling). Custom hosts can reuse the same helper when not using `bootstrap()`.

### Hot reload

<Since symbol="registerHotReload" />
<Since symbol="HotContext" />
<Since symbol="HotReloadContext" />

Under a Vite dev server with the `blit386/vite` plugin installed, calling `bootstrap()` again after the engine is
already initialized - exactly what happens on every hot-reloaded save - routes to a hot swap instead of starting a
second, unstoppable game loop. `registerHotReload(hot)` registers the active `import.meta.hot` context so the engine
knows a swap is possible; the plugin injects the call to it automatically into the demo/game's entry module, so you
never call it by hand.

`HotContext` is the structural type for that `hot` argument: the subset of Vite's `import.meta.hot` the engine depends
on (`data`, `on`, `invalidate`, `accept`). It is kept structural on purpose so the published engine never imports from
the `vite` package.

Depending on what changed, the swap is a prototype-only method swap, a full re-init, or a full page reload - see
[Hot Reload](guide-hot-reload.md) for the three tiers with worked examples. `IBTDemo` has an optional
`onHotReload(context: HotReloadContext)` hook for reacting to a swap:

```ts twoslash
import { type IBTDemo, type HotReloadContext } from 'blit386';

class Demo implements IBTDemo {
  onHotReload(context: HotReloadContext): void {
    console.log(`hot reload #${context.generation} (${context.reason})`);
  }

  async init(): Promise<boolean> {
    return true;
  }

  update(): void {}
  render(): void {}
}
```

<TypeTable type={{
    reason: { type: "'methods' | 'reinit'", description: "Which swap tier ran: 'methods' swapped the prototype in place, 'reinit' re-ran init() on a fresh instance" },
    generation: { type: 'number', description: 'Hot-swap generation number, incremented on every successful swap since page load' },
    snapshot: { type: 'Record<string, unknown>', description: "Previous instance's own enumerable fields, captured just before init() ran on the new one. Present only when reason is 'reinit'" },
  }} />

`onHotReload` never fires for a hardware-settings change - that always triggers a full page reload instead. Without a
registered hot-reload context (no `blit386/vite` plugin, or a second `bootstrap()` call outside a Vite HMR session), a
second call while already initialized logs an error and returns `false`. That guard is new in 1.4.0; before then a
second call silently started another unstoppable `GameLoop`.

## Initialization

<Since symbol="BT.init" />

<DemoEmbed demo="basics" title="BLIT386 basics demo" />

```ts twoslash
import { BT, type IBTDemo } from 'blit386';
declare const demo: IBTDemo;
declare const canvas: HTMLCanvasElement;
// ---cut---
const ok = await BT.init(demo, canvas); // low-level init; prefer bootstrap()
BT.displaySize; // Vector2i - configured logical resolution (clone per read)
BT.drawingBufferSize; // Vector2i | null - output buffer when set in configure()
BT.outputSize; // Vector2i - effective drawing-buffer size (clone per read)
BT.targetFPS; // number - fixed update() rate (simulation), not measured present FPS
BT.requestedBackend; // 'webgpu' | 'software' | null - resolved request (see below)
BT.activeBackend; // 'webgpu' | 'software' | null - backend that actually started
BT.screenOrientation; // 'landscape-primary' | … | null - Screen Orientation API type
BT.loadingAssetsCount; // number - in-flight image + audio + font loads (see API: Assets)
```

- `BT.init()` selects WebGPU or falls back to the Canvas 2D software renderer automatically.
- When not using `bootstrap()`, set `canvas.tabIndex = 0` and call `canvas.focus()` so keyboard events reach the canvas.
  `bootstrap()` skips that focus inside a cross-origin iframe until the visitor has interacted with it, since the
  browser blocks it there; clicking the canvas focuses it.

### Resolution model

<Since symbol="BT.displaySize" />
<Since symbol="BT.drawingBufferSize" />
<Since symbol="BT.outputSize" />

BLIT386 tracks several related pixel dimensions. Public configure/getter names (`displaySize`, `drawingBufferSize`,
`maxCanvasSize`) map to the layers below; display-tier is a separate post-process term.

| Term | What it is | Configure field | `BT` getter |
| --- | --- | --- | --- |
| Logical | Game/simulation coordinate space; where `render()` draws palette-indexed pixels | `displaySize` | `BT.displaySize` |
| Drawing buffer | GPU/canvas backing-store resolution; upscale target and display-tier post-process resolution | `drawingBufferSize` | `BT.drawingBufferSize` |
| _(derived)_ | Effective drawing-buffer size (`drawingBufferSize` when set, otherwise logical 1:1) | - | `BT.outputSize` |
| CSS cap | Maximum on-screen canvas size in CSS pixels (layout scales to the viewport, not beyond this) | `maxCanvasSize` | _(no getter)_ |
| Effect tier | Post-process chain stage: pixel tier at logical resolution; display tier at drawing buffer | _(requires drawing buffer)_ | _(see post-process docs)_ |

Typical WebGPU flow at default `320×240` logical with `640×480` drawing buffer:

```text
render() @ logical (320×240)
  → pixel-tier effects @ logical
  → palette resolve + upscale @ drawing buffer (640×480)  ← BT.outputSize
  → display-tier effects @ drawing buffer
  → swap chain → browser scales canvas (up to CSS cap 960×720)
```

<Callout title="Which size for CRT?">

CRT-style effects (scanlines, barrel distortion, RGB mask, bloom) are display-tier. They run at the drawing buffer - use
`BT.outputSize`, not `BT.displaySize`. Set `drawingBufferSize` larger than `displaySize` (for example `320×240` logical
and `1280×960` buffer) so curvature and scanlines are not quantized onto the logical pixel grid. Display-tier
registration throws when `drawingBufferSize` is unset. Pixel-native effects (`PixelGlitch`, `PixelMosaic`) are
pixel-tier and run at `BT.displaySize` (logical).

</Callout>

<Callout title="What is `BT.outputSize`?">

The effective drawing-buffer width and height in pixels: `drawingBufferSize ?? displaySize`. Palette resolve/upscale and
the display-tier chain both operate at this size. When `drawingBufferSize` is omitted, logical and drawing buffer match
(1:1). Each read returns a clone. There is no `HardwareSettings.outputSize` field - only the runtime getter.

See [Post-Process Effects](guide-post-process-effects.md) for tier routing and presets.

</Callout>

<Callout title="Capturing at displaySize instead of outputSize">

Pass `{ size: 'display' }` to `BT.captureFrame()` or `BT.downloadFrame()` for one PNG pixel per logical pixel, without
display-tier effects; the F9 / Shift+F9 dev shortcuts use the same path (Shift+F9 does nothing while `BT.renderAt` holds
the loop). See [Which size?](api-rendering.md#which-size).

</Callout>

### Responsive display

<Since symbol="ResponsiveDisplaySettings" />

Set `responsiveDisplay` instead of `displaySize` when the game should fill a wide space: a full-width band, an embed, a
window the player resizes. The logical height stays fixed; the logical width follows the canvas's parent element, at a
whole-number pixel scale so pixels stay crisp.

```ts twoslash
import { BT, type HardwareSettings, type IBTDemo, Rect2i, type Vector2i } from 'blit386';

class Runner implements IBTDemo {
  private ground = new Rect2i(0, 0, 0, 0);

  configure(): Partial<HardwareSettings> {
    return { responsiveDisplay: { height: 150, minWidth: 200, maxWidth: 640 } };
  }

  async init(): Promise<boolean> {
    this.layout(BT.displaySize);

    return true;
  }

  onDisplayResize(size: Vector2i): void {
    this.layout(size);
  }

  update(): void {}

  render(): void {
    BT.clear(0);
    BT.drawRectFill(this.ground, 1);
  }

  // Everything sized from the display is rebuilt here, at start and after every resize.
  private layout(size: Vector2i): void {
    this.ground = new Rect2i(0, size.y - 10, size.x, 10);
  }
}
```

How the size is picked:

- The scale is the largest whole number at which `height` fits the parent's height and `minWidth` fits its width.
- The logical width is the parent's width divided by that scale, rounded down and clamped to `minWidth` and `maxWidth`.
  Past `maxWidth` the canvas stops growing and the page centers it.
- When even 1× does not fit (a parent shorter than `height`, or narrower than `minWidth`), the canvas is shrunk to fit
  and keeps its aspect ratio. Only this case is not a whole-number scale.

For example, `height: 150` in a `1280×300` CSS band runs at 2× with a `640×150` logical display. On a `375` px wide
phone in the same band it runs at 2× with `187×150`.

What the engine does on a resize:

- It waits until the parent's size has settled for 150 ms, so dragging a window rebuilds once, not every frame.
- At the next frame boundary, before `update()` or `render()`, it resizes its render targets, the overlay layout and the
  pointer mapping, then calls `onDisplayResize(size)`. `BT.displaySize` already reads the new size.
- `onDisplayResize` never fires at start: the size is final before `init()`, so read `BT.displaySize` there.

<Callout title="The game owns everything it built from the old size">

Positions, cameras and camera bounds, cached layouts, tilemap viewports, anything sized from `BT.displaySize` - the
engine cannot know what they mean, so it leaves them alone. Recompute them in `onDisplayResize`. Effects, sprites, the
palette, audio and the overlay's open state carry over.

</Callout>

Rules and limits:

- The canvas's parent must have a definite height, such as `height: 300px` or `height: 100dvh`. The engine measures the
  parent with the canvas left out, so a parent whose height comes only from its content measures 0, and `init()` fails
  with a console message saying so. A canvas with no parent element fails the same way.
- `responsiveDisplay` cannot be combined with `displaySize`, `drawingBufferSize` or `maxCanvasSize`; `init()` fails when
  `configure()` returns any of them alongside it, even as `null`.
- The drawing buffer always matches the logical size, so display-tier post-process effects (CRT and similar) cannot be
  added in this mode: `BT.effectAdd` throws for one. Pixel-tier effects work.
- Pointer positions are re-mapped to the new size when a resize applies, so a pointer that has not moved reads its new
  logical position with zero delta.
- The canvas gets `data-display-mode="responsive"` and an exact CSS width and height, so page CSS can tell the modes
  apart.
- A parent that measures 0 later (hidden with `display: none`) keeps the last size until it is visible again.
- `BT.renderAt` replays at the current size. A resize waits until a seek finishes, and while `BT.renderAt` keeps the
  game parked it waits until `BT.resume()`. A replay matches live play only at the size it was recorded at.

### Hardware settings

<Since symbol="HardwareSettings" />
<Since symbol="OutputUpscaleFilter" />

Resolved after `configure()`; the hook may return a partial object.

- `configure()` may return only the fields you want to override.
- The engine merges them with `defaultConfig()` via `mergeHardwareSettings()` (also exported).
- Omit `displaySize` to inherit the full default resolution and `640×480` output buffer.
- Include `displaySize` when you want a custom logical size; optional fields you omit then stay unset (for example no
  `drawingBufferSize` means a 1:1 drawing buffer).

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `displaySize` | `Vector2i` | `320×240` | Logical render resolution |
| `drawingBufferSize` | `Vector2i` | `640×480` | Drawing buffer size; enables display-tier effects when set |
| `maxCanvasSize` | `Vector2i` | `960×720` | CSS cap - maximum on-screen canvas size |
| `responsiveDisplay` | `ResponsiveDisplaySettings` | _unset_ | Fixed logical `height`, width following the canvas's parent, optional `minWidth` / `maxWidth`. Replaces the three sizes above; see [Responsive display](#responsive-display) |
| `targetFPS` | `number` | `60` | Fixed `update()` rate (simulation ticks per second) |
| `backend` | `'webgpu' \| 'software'` | `'webgpu'` | Force rendering backend |
| `audioVoices` | `number` | `16` | Max simultaneous SFX voices, `1`-`64`; sizes the fixed SFX voice pool (when full, a new sound steals an eligible voice, or is dropped when no eligible voice exists) |
| `outputUpscaleFilter` | `OutputUpscaleFilter` (`'nearest' \| 'linear'`) | `'nearest'` | Upscale filter; also the type of `FullscreenEffect.samplerFilter` |
| `isDetectingDroppedFrames` | `boolean` | `false` | Log a console warning on missed vsync |
| `isCapturingPointerScroll` | `boolean` | `false` | Opt into canvas wheel `preventDefault` and `BT.pointerScrollDelta`; also gates `touch-action` (`none` when capturing, `pan-y` otherwise) so touch tap-hold-scroll follows the same opt-in (page scrolls over the canvas when off). The overlay palette band can also force capture (and `touch-action: none`) while a pointer is over it, even when this flag is `false` |
| `isCapturingKeyboardScroll` | `boolean` | `false` | Opt into canvas `keydown` `preventDefault` for arrow keys, Space, PageUp/PageDown, Home, and End (page scrolls when off) |
| `isWakeLockEnabled` | `boolean` | `false` | Request a screen wake lock after init to prevent mobile screen dimming/locking during gameplay (silent no-op if unsupported) |
| `isHDREnabled` | `boolean` | `false` | Ask for an HDR canvas, so palette slots with an intensity above `1` can be brighter than white. WebGPU only; makes the canvas opaque. See [HDR canvas](#hdr-canvas) |
| `preferredOrientation` | `PreferredOrientation` | `'any'` | Attempt `screen.orientation.lock()` after init (`'landscape'` / `'portrait'`); `'any'` skips the lock (silent no-op if unsupported) |
| `keyboardLayout` | `'versus' \| 'single'` | `'versus'` | Built-in keyboard map: `'versus'` gives player 0 WASD and player 1 the arrows; `'single'` gives player 0 WASD and the arrows and moves player 1 to IJKL, and turns on `isCapturingKeyboardScroll` unless set explicitly. See [the input guide](guide-input.md#keyboard-layouts) |
| `isSplashEnabled` | `boolean` | _unset_ | Play the BLIT386 splash before the game starts. Unset means shown in release builds, hidden in development. See [the splash guide](guide-splash.md) |
| `splashColorDark` | `Color32` | `Color32.black` | Dark endpoint of the splash's 16-step gray ramp |
| `splashColorLight` | `Color32` | `Color32.white` | Light endpoint of the splash's 16-step gray ramp |
| `isFrameCaptureShortcutEnabled` | `boolean` | _unset_ | F9 copies the current frame to the clipboard, and Shift+F9 downloads it as a timestamped PNG - both at logical `BT.displaySize` rather than `BT.outputSize` (like `BT.captureFrame({ size: 'display' })`) and without display-tier post-process effects, see the callout above. Unset means enabled in development builds, disabled in release. Set `true` to keep both in a production build, or `false` to free up F9 and Shift+F9 |
| `isOverlayEnabled` | `boolean` | `true` | Engine overlay HUD after each `render()`. Unset means on, or off when the URL carries the valueless `?nooverlay` flag ([Overlay](guide-overlay.md#the-nooverlay-url-flag)) |
| `isOverlayVisibleAtStart` | `boolean` | `false` | Show overlay body (metrics/palette/custom rows) on first frame |
| `isOverlayToggleHintVisible` | `boolean` | `true` | Draw toggle hint icon while overlay body is hidden |
| `isOverlayToggleEnabled` | `boolean` | `true` | Enable Backquote and bottom-left corner toggle input |
| `isOverlayToggleHitDebugVisible` | `boolean` | `false` | Draw a 1 px outline of the bottom-left `17×13` toggle hit region (for hit-zone tuning) |
| `isOverlayPaletteEnabled` | `boolean` | `false` | Live palette swatch grid in the overlay bottom band (opt-in) |
| `overlayPaletteColumns` | `number` | _unset_ | Max palette swatches per grid row (default: widest fit) |
| `overlayPaletteRowsVisible` | `number` | _unset_ | Max visible palette grid rows (default: all rows; band height capped) |
| `overlayStyle` | `OverlayStyle` | _unset_ | Optional bar/text/gap palette indices for overlay |
| `isOverlayTimingChartEnabled` | `boolean` | `false` | Scrolling update/render timing chart between title and metrics rows |
| `overlayTimingChartHeight` | `number` | `22` | Timing chart band height in pixels when the chart is enabled |
| `overlayTimingChartStyle` | `OverlayTimingChartStyle` | _unset_ | Optional timing chart palette indices (defaults to overlay bar/text) |
| `overlayTimingChartDiagnostics` | `false \| 'minimal' \| 'rich'` | _unset_ | Renderer diagnostic visualization on the timing chart (`'minimal'` when chart enabled and omitted) |
| `isOverlayRendererDiagnosticsBarEnabled` | `boolean` | `false` | Optional GPU diagnostics text row below frame timing metrics |
| `isOverlayAudioMetersEnabled` | `boolean` | `false` | Per-bus level bars and voices/steal/drop text readout band |
| `overlayAudioMeterHeight` | `number` | `13` | Audio meter band height in pixels when audio meters are enabled |
| `overlayAudioMeterStyle` | `OverlayAudioMeterStyle` | _unset_ | Optional audio meter palette indices (defaults to overlay text/gap) |

- `displaySize`, `drawingBufferSize`, and `maxCanvasSize` must be positive whole-number pixel dimensions.
- Each size is capped at `8192×8192` per axis and `16,777,216` total pixels (`4096×4096`).
- Invalid sizes make initialization fail before the engine applies canvas layout, sets canvas backing dimensions, or
  allocates renderer buffers.
- `BT.init()` returns `false` and logs a specific `[BT]` message to the browser console (press F12); the on-canvas
  bootstrap error stays a generic init failure message.
- In WebGPU mode, the requested logical and output sizes must also fit the active adapter/device `maxTextureDimension2D`
  limit.
- GPU limit failures do not fall back to the software renderer.

The overlay-related fields above (`isOverlay*`, `overlay*`) are documented in detail in [Overlay](api-overlay.md).

### Getters vs. configuration fields

<Since symbol="BT.targetFPS" />

| Kind | `BT` getter | `HardwareSettings` field |
| --- | --- | --- |
| Mirror | `displaySize`, `drawingBufferSize`, `targetFPS` | same names |
| Mirror | `requestedBackend` | `backend` |
| Derived | `outputSize` (`drawingBufferSize ?? displaySize`) | _(none)_ |

- `activeBackend` is runtime state (what actually started; may differ from `requestedBackend` after WebGPU fallback).
  See [Resolution model](#resolution-model) for drawing-buffer vocabulary.
- `isAudioUnlocked` is runtime state too: `false` until a user gesture resumes the audio context, `true` for the rest of
  the session afterward. See [API: Audio](api-audio.md#unlock-state).
- `screenOrientation` is runtime state from the Screen Orientation API (`null` when unavailable). See
  [Screen orientation](api-browser-support.md#screen-orientation).
- `isReducedMotionPreferred` is runtime state too: resolves `prefers-reduced-motion` (or a `?reducedmotion` /
  `?noreducedmotion` URL override). See [Reduced motion](#reduced-motion).
- `isHDRActive` is runtime state too: whether the engine boosts palette slots with an intensity above `1` right now. It
  can change while the game runs. See [HDR canvas](#hdr-canvas).
- `BT.random` is runtime state too: a live, always-present `Random` instance (time-seeded at engine start). Reseed with
  `BT.randomSeed(seed)` for reproducible runs, or open the page with `?seed=N` (since 1.7.1) - applied in `init()`
  before the demo's own `init()`, in release builds too, so a `randomSeed` call there still wins. See
  [API: Random](api-random.md#engine-default-btrandom).

### Before `BT.init()`

Every `BT` member can be read before `BT.init()` resolves, for example from a loading screen or a test. The rule: a
value with a configure default returns that default as a fresh, mutable copy; a value with no sensible default
(`palette`, `systemFont`) throws; a value that only exists once something has started returns `null`, `0`, `false`, or
`(0, 0)`.

| Member | Before `BT.init()` | Why |
| --- | --- | --- |
| `displaySize` | `320×240` | Configure default |
| `drawingBufferSize`, `outputSize` | `640×480` | Configure default |
| `targetFPS` / `deltaSeconds` | `60` / `1/60` | Configure default |
| `requestedBackend`, `activeBackend` | `null` | Nothing was requested or started yet |
| `timeSeconds`, `ticks`, `renderAlpha` | `0` | The loop has not run |
| `camera`, `pointerPos()`, `pointerDelta()`, `systemPrintMeasure()` | a new `(0, 0)` | No camera, pointer, or font yet |
| `pointerScrollDelta`, `gamepadCount`, `loadingAssetsCount` | `0` | Nothing tracked yet |
| `inputString` | `''` | No key events yet |
| `isReady`, `isSplashVisible`, `isAudioUnlocked`, `isMusicPlaying`, `isHDRActive` | `false` | Nothing started |
| `isDown`, `isKeyDown`, `isPointerActive`, `isGamepadConnected`, and the other input queries | `false` / `0` | No input attached |
| `nativeScreenToDisplayPos()` | `null` | No canvas yet |
| `splashState` | `'disabled'` | The splash resolves during `init()` |
| `isDevMode`, `isReducedMotionPreferred`, `screenOrientation`, `random` | live value | Need no engine |
| `audioVolumeGet()`, `musicVolumeGet()` | `1` | Bus default |
| `testState()` | `{ ticks: 0, backend: null, state: null }` | No game running |
| `palette`, `systemFont` | throws | No default exists, and a silent stand-in would hide the bug |
| `inputMap()` | kept | `init()` seeds the layout, then reapplies the call |
| `musicPlay()`, `musicStop()` | validate their options, then do nothing | A bad `volume` or `fadeMs` fails the same way before and after init |
| Draw calls (`drawRect`, `systemPrint`, ...) | report "engine not ready" once, draw nothing | Drawing belongs in `update()` / `render()` |

Since 1.9.0, `displaySize`, `drawingBufferSize`, and `outputSize` return the configure default (they returned `(0, 0)`
or `null` before), `camera` and `pointerPos()` / `pointerDelta()` return a new vector instead of a frozen one, and an
early `inputMap()` call is no longer discarded.

### Screen orientation

<Since symbol="BT.screenOrientation" />
<Since symbol="PreferredOrientation" />

`BT.screenOrientation` reads the current `screen.orientation.type` string (for example `'landscape-primary'` or
`'portrait-secondary'`), or `null` when the API is missing. After a successful `init()`, the engine also:

- Listens for orientation `change` and calls optional `IBTDemo.onOrientationChange(type)` when the demo implements it.
- Attempts `screen.orientation.lock()` when `HardwareSettings.preferredOrientation` is `'landscape'` or `'portrait'`
  (default `'any'` skips the lock). Lock failures are silent no-ops and never fail `init()`.

Showing a "please rotate your device" prompt is a demo concern - the engine only supplies the getter, the change hook,
and the optional lock. Browser support details live in [Screen orientation](api-browser-support.md#screen-orientation).

```ts twoslash
import { BT, type HardwareSettings, type IBTDemo } from 'blit386';

class Demo implements IBTDemo {
  configure(): Partial<HardwareSettings> {
    return { preferredOrientation: 'landscape' };
  }

  onOrientationChange(type: string): void {
    console.log('orientation:', type, BT.screenOrientation);
  }

  async init(): Promise<boolean> {
    return true;
  }

  update(): void {}

  render(): void {}
}
```

### Reduced motion

<Since symbol="BT.isReducedMotionPreferred" />

`BT.isReducedMotionPreferred` reads the browser's `prefers-reduced-motion` setting. After a successful `init()`, the
engine also listens for changes and calls optional `IBTDemo.onReducedMotionChange(prefersReduced)` when the demo
implements it - the preference can change while your game is running, the same way orientation can.

Reducing your own animation fidelity, screen-shake, or particle counts is a demo concern - the engine only supplies the
getter and the change hook. The built-in splash does respect it; see
[The splash and reduced motion](guide-splash.md#reduced-motion).

```ts twoslash
import { BT, type IBTDemo } from 'blit386';

class Demo implements IBTDemo {
  onReducedMotionChange(prefersReduced: boolean): void {
    console.log('reduced motion:', prefersReduced, BT.isReducedMotionPreferred);
  }

  async init(): Promise<boolean> {
    return true;
  }

  update(): void {}

  render(): void {}
}
```

`?reducedmotion` and `?noreducedmotion` are valueless URL flags for testing either state without changing OS settings or
devtools media emulation; `?noreducedmotion` wins when both are present.

### HDR canvas

<Since symbol="BT.isHDRActive" />

Set `isHDREnabled: true` in `configure()` to let palette slots go brighter than white on an HDR screen. The setting only
prepares the canvas. Which colors glow, and how much, is up to [`palette.setIntensity()`](api-palette.md#hdr-intensity).

`BT.isHDRActive` tells you whether the engine boosts slots with an intensity above `1` right now:

```ts twoslash
import { BT, type HardwareSettings, type IBTDemo, Vector2i } from 'blit386';

class Demo implements IBTDemo {
  configure(): Partial<HardwareSettings> {
    return { isHDREnabled: true };
  }

  async init(): Promise<boolean> {
    const palette = BT.paletteCreate(16);

    palette.applyHUD();
    BT.paletteSet(palette);

    return true;
  }

  update(): void {}

  render(): void {
    BT.clear(2);
    BT.systemPrint(new Vector2i(8, 8), 1, BT.isHDRActive ? 'HDR on' : 'HDR off');
  }
}
```

It is `false` when any of these is true:

- `BT.init()` has not set up the canvas yet.
- `isHDREnabled` is off.
- The software renderer is running.
- The browser refused the HDR canvas.
- The browser does not report an HDR screen.

The first four are settled at startup. The last one can change at any time, when the player moves the window to another
screen or turns HDR on or off in the system settings. The engine follows the change by itself on the next frame, and
there is no change hook, so read the getter each frame if you show the state.

`true` is not a promise that the player sees a difference. How much brighter than white a screen can go depends on the
screen and its brightness setting, and a browser does not tell the game. See
[Choosing intensities](guide-palette.md#choosing-intensities).

What else changes with the setting on:

- The canvas is opaque on WebGPU, even in a browser that refuses HDR: the page behind it cannot show through
  [see-through palette slots](api-rendering.md#partially-transparent-palette-slots).
- An HDR canvas uses twice the memory of a standard one.
- [Display-tier effects](guide-post-process-effects.md#effects-on-an-hdr-canvas) can go past white. On a screen without
  HDR, several of them stacked can look slightly different than without the setting.
- A captured frame keeps the authored colors, so the screen dims for that one frame. `BT.isHDRActive` stays `true`
  meanwhile. See [Captures of an HDR game](api-rendering.md#captures-of-an-hdr-game).

The setting is read once at startup, and changing it during development reloads the page. Which browsers accept an HDR
canvas is in [Browser Support](api-browser-support.md#hdr-canvas).

### Requested vs. active backend

<Since symbol="BT.requestedBackend" />
<Since symbol="BT.activeBackend" />
<Since symbol="Backend" />

Two getters disambiguate what you asked for from what is running. Both are typed `Backend | null`, where `Backend` is
`'webgpu' | 'software'`:

| Getter | When set | Meaning |
| --- | --- | --- |
| `BT.requestedBackend` | After hardware settings load (`configure()` merge + URL override), before or after renderer init | Backend the engine will try / tried to start (`'webgpu'` default when omitted) |
| `BT.activeBackend` | After successful renderer init only | Backend that actually started (`null` before init or on init failure) |

`configure().backend` and `BT.requestedBackend` both describe the request, but only the getter reflects post-merge
resolution:

- `demo.configure()` may return a partial object; the engine merges it with `defaultConfig()`.
- `?backend=software` mutates the resolved `HardwareSettings.backend` before `initRenderer()` runs (during
  `loadHardwareSettings()`). A page opened as `/demos/crt-pipboy.html?backend=software` therefore reports
  `BT.requestedBackend === 'software'` even when `configure()` asked for WebGPU.

Fallback: When `requestedBackend` is `'webgpu'` (explicit or default) and WebGPU init fails, the engine logs a warning
and starts the software renderer. Then `activeBackend === 'software'` while `requestedBackend` stays `'webgpu'`.

The WebGPU renderer module is loaded lazily during init (only after a successful adapter/device setup). Browsers without
WebGPU globals (for example Firefox on Linux without Nightly) can therefore start the software backend or auto-fallback
without hitting module-load errors from WebGPU-only code.

### Runtime checks (post-process, capture, etc.)

Use `activeBackend`, not `requestedBackend`:

```ts twoslash
import { BT } from 'blit386';
// ---cut---
// Correct: gate on the backend that actually started; BT.effectAdd takes one effect
if (BT.activeBackend === 'webgpu') {
  for (const fx of BT.preset.crtPipBoy()) {
    BT.effectAdd(fx);
  }
}

// Misleading after fallback: requestedBackend may still be 'webgpu'
if (BT.requestedBackend === 'webgpu') {
  for (const fx of BT.preset.crtPipBoy()) {
    BT.effectAdd(fx); // throws once activeBackend is software
  }
}
```

Forcing software up front avoids the fallback path entirely:

```ts twoslash
import { type HardwareSettings } from 'blit386';
// ---cut---
function configure(): Partial<HardwareSettings> {
  return { backend: 'software' /* ... */ };
}
// requestedBackend === activeBackend === 'software' after init
```

### Dev vs. release mode

<Since symbol="BT.isDevMode" />

`BT.isDevMode` answers one question: is this a development build. Games and demos can gate debug HUDs, cheat keys,
verbose logging, or test fixtures on it instead of inventing a build-mode signal of their own.

```ts twoslash
import { BT, type IBTDemo } from 'blit386';

class Demo implements IBTDemo {
  async init(): Promise<boolean> {
    return true;
  }

  update(): void {
    if (BT.isDevMode) {
      console.log('dev build - verbose logging enabled');
    }
  }

  render(): void {}
}
```

Resolution order, first match wins:

1. `globalThis.__BLIT386_DEV__`, set at runtime by the
   [`blit386/vite` plugin](guide-hot-reload.md#the-blit386vite-plugin)'s injected snippet. A runtime assignment, not a
   bundler define, so it works regardless of how the engine itself was built or bundled.
2. A live Vite HMR context, as a late fallback (see [Hot Reload](guide-hot-reload.md)).
3. Otherwise, release.

The underlying resolver also accepts an explicit override that always wins over both signals above; nothing in the
public `BT` surface offers one today, so this only matters if you call the internal resolver directly.

Neither `import.meta.env.DEV` nor a bundler `define` can back this getter: the engine ships both ESM and CJS builds and
is pre-built into `dist` before a consumer's bundler ever sees it, so a define declared in the consumer's config does
not reliably reach a pre-bundled dependency.

<Callout title="This is DX gating, not DRM">

Any consumer can flip `globalThis.__BLIT386_DEV__` by hand. `BT.isDevMode` exists to make ordinary dev-vs-release
decisions easy, not to make release builds tamper-proof.

</Callout>

<Callout type="warn" title="Read it from update()/render(), not module scope">

The `blit386/vite` plugin's snippet is appended after the rest of the entry module, so it runs after that module's own
top-level code but before `update()`/`render()` ever run. A module-scope `BT.isDevMode` read (for example a
`const isDev = BT.isDevMode;` at the top of a file the entry module imports) can observe `false` even in a dev build.
Read it inside a lifecycle method instead.

</Callout>

A consumer who skips the `blit386/vite` plugin reads as release everywhere the plugin's marker would otherwise apply -
see [The `blit386/vite` plugin](guide-hot-reload.md#the-blit386vite-plugin) for what installing it actually does.

### Test state for agent play-testing

<Since symbol="BT.testState" />
<Since symbol="TestStateSnapshot" />

An agent play-testing a game in a browser (a built-in browser pane or a CDP script) needs the game's state as JSON, not
guessed from pixels. Give the game class an optional `testState()` hook that returns plain JSON, and read it with
`BT.testState()`. In dev builds `BT` is already exposed as `window.BT`, so the agent's evaluate call is
`window.BT.testState()` - no per-game global and no `declare global` block.

```ts twoslash
import { BT, type IBTDemo, Vector2i } from 'blit386';

class Demo implements IBTDemo {
  private score = 0;
  private lives = 3;
  private readonly player = new Vector2i(160, 200);

  async init(): Promise<boolean> {
    return true;
  }

  update(): void {}

  render(): void {}

  testState(): unknown {
    return { score: this.score, lives: this.lives, player: this.player };
  }
}

// From the browser console or an agent's evaluate call (dev build):
// window.BT.testState()
// -> { ticks: 812, backend: 'webgpu', state: { score: 0, lives: 3, player: { x: 160, y: 200 } } }
const snapshot = BT.testState();
```

`BT.testState()` returns a `TestStateSnapshot` envelope:

| Field | Value |
| --- | --- |
| `ticks` | `BT.ticks` - always present, so an agent can tell whether the game advanced between two calls |
| `backend` | `BT.activeBackend` |
| `state` | Deep copy of the hook's result, or `null` when the game has no hook |
| `error` | Only when the readout failed: the message, with `state: null` |

- The hook is looked up on the running game instance on every call, so it keeps working after a `'reinit'`
  [hot reload](guide-hot-reload.md) swaps in a new instance.
- The result goes through `JSON.parse(JSON.stringify(...))`. Callers get plain data they cannot use to mutate live game
  objects; class instances such as `Vector2i` arrive as `{ x, y }`, and functions and `undefined` fields are dropped.
- `BT.testState()` never throws. A throwing hook, a cycle, or a `BigInt` logs `[BT] testState() threw:` to the console
  and comes back as `state: null` with the message in `error`.
- Synthetic pointer events dispatched on the canvas need a `pointerType` (`'mouse'`, `'touch'`, or `'pen'`); an empty
  one is treated as the mouse, and touch or pen contacts are only tracked when the event says so.
- The engine never calls `testState()` on its own, so the hook costs nothing unless something reads it. `BT.testState()`
  also exists in release builds; only the `window.BT` global is dev-only (see `BootstrapOptions.exposeGlobal`).

<DemoEmbed demo="test-state" title="BLIT386 test state demo" />

### Engine readiness

<Since symbol="BT.isReady" />

`BT.isReady` is `true` only once `BT.init()` (or `bootstrap()`) has resolved and the game loop exists - the same moment
`BT.renderAt`, `BT.captureFrame`, and `BT.testState` become safe to call. It stays `false` before init, while the splash
is still covering the screen (the loop is created only after the splash handoff), and after a failed init. A parked seek
does not flip it back to `false`: the loop object is still there.

A second `BT.init()` call made while one is still in flight is rejected (it resolves to `false` and changes nothing),
and `BT.isReady` stays `false` for the whole duration of any `init()`, including a re-init after an earlier success.

A `BT.init()` call made after an earlier one resolved restarts the engine cleanly (since 1.9.0). It stops the running
game loop, detaches input and audio, and destroys the previous GPU device before creating a new one, so only one loop
ever runs and a "back to title" restart does not leak GPU memory. Sprite sheets and fonts you kept from the earlier run
rebuild their texture on the new device the next time they are drawn. The palette, palette effects, and post-process
effects do not carry over: `BT.palette` throws until the new `init()` calls `BT.paletteSet()`, so set them again there.
The BLIT386 splash plays once per page load, so a restart runs your `init()` without it and `BT.splashState` keeps its
value (`'done'` when the splash played). A `BT.renderAt` seek already running finishes before the restart begins, and
one called while the restart runs rejects, as it does before the first init.

Poll it from an external driver that loads the page and needs to wait before seeking or reading state. Prefer it over
matching the error text from a premature `renderAt`. In a dev build, `bootstrap()` sets `window.BT` when it finishes
whether the boot succeeded or failed, so the console can still inspect a broken game. Wait on `window.BT?.isReady`, not
on `window.BT` existing.

```ts twoslash
import { BT } from 'blit386';
// ---cut---
while (!BT.isReady) {
  await new Promise((r) => setTimeout(r, 16));
}
await BT.renderAt(3.2);
```

### Seeking a frame with renderAt

<Since symbol="BT.renderAt" />
<Since symbol="BT.resume" />
<Since symbol="RenderAtOptions" />
<Since symbol="RenderAtFrom" />

`BT.renderAt(seconds)` jumps the fixed-step clock to a time and renders exactly the frame at that tick - no
`requestAnimationFrame`, so it works in hidden tabs and headless browsers. It is what a screenshot tool uses to capture
exactly second 3.2, and how a sync editor scrubs a timeline.

```ts twoslash
import { BT } from 'blit386';
// ---cut---
await BT.renderAt(3.2); // tick 192 at 60 FPS
const png = await BT.captureFrame({ size: 'display' }); // the seeked frame
BT.resume(); // keep playing from tick 192
```

| `from` | What happens |
| --- | --- |
| `'start'` (default) | Stops the loop, resets engine-owned state, builds a fresh instance of your game class and runs its `init()`, steps `update()` from tick 0 to the target, renders once |
| `'current'` | Stops the loop and steps forward from the current tick; rejects a target in the past |

- The target tick is `Math.round(seconds * BT.targetFPS)`. After `BT.ticksReset()`, a `'start'` seek still counts
  `seconds` from the boot run's tick 0 (it replays `init()`), not from the reset point.
- A `'start'` seek resets the `BT.random` stream (back to where it was before the boot `init()`, so a time-seeded or
  `?seed=` stream replays identically), palette effects, post-process effects, camera, pending input edges, and ticks.
- A `'start'` seek replays into a new instance of your game class (`new YourGame()`, then `init()`), so every field
  starts from its initializer exactly as in the boot run - a counter, a clock, or an array the old run filled cannot
  carry over. The new instance becomes the one `update()`, `render()`, and the orientation and reduced-motion hooks
  reach. The constructor must take no arguments, as it does for `bootstrap()`: a class instance you built with arguments
  and passed to `BT.init(demo, canvas)` replays as a default-built copy, so keep per-run setup in `init()`.
- If the constructor throws, `renderAt` rejects before anything is reset, so the game is exactly as it was. If `init()`
  fails (it returns `false` or throws), `renderAt` rejects, the previous instance stays active, and the tick count, the
  `BT.random` stream position, the camera offset, and the post-process clock are put back, so `BT.resume()` continues
  the old game where it was (`BT.random.seedValue` then reads `undefined` unless nothing had drawn since the seed). Not
  restored: palette effects and post-process effects the seek cleared (clearing disposes them, so start them again),
  pending input edges, and anything the failed `init()` already did to the engine, such as slot colors it set. Palette
  effects the failed `init()` started are cleared. An object-literal game has no fresh instance, so the failed `init()`
  ran on the live object and any field it wrote before failing stays changed.
- An object literal passed to `BT.init(demo, canvas)` has no class to build from, so its `init()` re-runs on the same
  object and must reset every field itself.
- State outside the instance is still yours to reset: module-level variables, objects shared between runs, DOM
  listeners, and the palette. A seek does not restore slot colors or intensities, so build the `Palette` you pass to
  `BT.paletteSet()` inside `init()` (or reset its slots there). Reusing one object from a module constant carries over
  whatever a palette cycle already rotated. The splash and its fade-in are not replayed. As in the live run, palette
  effects that `init()` starts behind the splash are dropped, so start a palette cycle you want to see from `update()`
  (for example on tick 0) when the splash is on.
- A seek costs one `update()` per tick: three minutes at 60 FPS is 10,800 calls. A game whose animation is a function of
  `BT.timeSeconds` seeks instantly; heavy per-tick simulation seeks slowly by design. For an export that renders many
  frames in order, seek once with `'start'`, then step forward with `'current'` - repeated `'start'` seeks replay from
  tick 0 each time.
- The loop stays stopped after a seek. `BT.captureFrame()` re-renders the seeked frame to capture it (no clock moves),
  and `BT.resume()` restarts the loop from that tick. Calling `renderAt` again without resuming is fine.
  `BT.captureFrame()` and `BT.resume()` run in call order with `renderAt`: each takes effect after every `renderAt`
  called before it and before any called after it. So an un-awaited `BT.renderAt(5)` followed by `BT.captureFrame()`
  captures the frame at 5 seconds, and `BT.renderAt(1); BT.resume(); BT.renderAt(2)` ends stopped on second 2.
  `BT.resume()` returns a promise that settles once the loop has restarted; awaiting it is optional. If the game's
  `render()` throws while the seeked frame is re-rendered for a capture, `BT.captureFrame()` rejects with that error.
- The engine overlay measures nothing while a seek holds the loop: present FPS reads `BT.targetFPS`, the frame,
  `update()` and `render()` times read `0.0ms`, the draw-call and renderer counts, the audio levels and the active,
  stolen and dropped voice counts read 0, and the timing chart is empty. The seeked frame and every capture of it show
  the same overlay on every run. Live play measures as usual again after `BT.resume()`.
- In a game with [`isHDREnabled`](#hdr-canvas), a capture draws the held frame once in its authored colors, and nothing
  redraws it afterwards, so it stays without the HDR boost until `BT.resume()` or the next seek. For the same reason, a
  held frame does not follow a move to another screen.
- The F9 shortcut copies the seeked frame the same way. Shift+F9 does nothing while the loop is stopped (it is read on
  the update tick, and none runs); call `BT.downloadFrame()` or press it after `BT.resume()`.
- The audio context is suspended during the seek and until `BT.resume()`, and `BT.soundPlay` calls made by stepped
  updates are dropped (they return `INVALID_SOUND_REF`). Music started by `init()` during a `'start'` seek plays from
  its beginning after resume - realigning it needs music seeking, which has not shipped yet.
- `renderAt` rejects before `init()` has finished, while the splash is up, for a negative, non-finite, or too-large
  time, for options that are not an object (`BT.renderAt(3, 'current')` instead of
  `BT.renderAt(3, { from: 'current' })`), for an unknown `from`, for a past target with `'current'`, and when the re-run
  `init()` fails. Overlapping calls run one after another. When a seek fails after it started (for example the re-run
  `init()` fails), the loop stays stopped - call `BT.renderAt` again or `BT.resume()`.
- On one machine and backend, the frame `renderAt(n / BT.targetFPS)` produces is byte-identical to the frame the live
  loop draws at tick `n` when that live frame also lands exactly on the tick, on WebGPU and software. A seek renders
  with `BT.renderAlpha` at `0`; a live frame drawn between two ticks can have a larger `renderAlpha`, so a game that
  interpolates motion in `render()` draws those in-between frames differently. Palette effects advance once per fixed
  update on the tick clock (`BT.ticks * 1000 / BT.targetFPS`), never `performance.now()`, so a seek runs exactly the
  palette updates live play ran. Four things are outside the guarantee:
  - anything your own code reads from `performance.now()` or `Date.now()`
  - state `render()` changes, because a seek calls `render()` once, at the end (start effects and change state in
    `init()` or `update()`)
  - a custom post-process effect that adds up the `deltaMs` it receives - it gets one delta per rendered frame live and
    one combined delta in a seek, equal only up to float rounding. Drive its time-based uniforms from `BT.timeSeconds`,
    as the built-in effects' `time` fields expect.
  - the engine overlay, which measures a live frame but shows the held readouts above in a seeked one - turn it off to
    compare a live frame with a seeked one

### Splash state

<Since symbol="BT.isSplashVisible" />
<Since symbol="SplashState" />

`BT.isSplashVisible` is the one-term query game code should use: `true` while the BLIT386 splash is on screen, `false`
otherwise. The useful thing it buys an `init()` is knowing that something is covering for it, so slow optional work can
happen while the splash holds rather than after the first frame.

```ts twoslash
import { BT } from 'blit386';

declare function preloadOptionalAssets(): Promise<void>;
// ---cut---
async function init(): Promise<boolean> {
  if (BT.isSplashVisible) {
    // Something is covering for us - use the time to preload extras.
    await preloadOptionalAssets();
  }

  return true;
}
```

<Since symbol="BT.splashState" />

`BT.splashState` is the raw lifecycle state: `'disabled' | 'fadingIn' | 'shown' | 'fadingOut' | 'done'`. Both terminal
values mean the same thing to a consumer - not on screen, never will be again - so code written as
`state !== 'disabled' && state !== 'done'` is really asking `isSplashVisible`. Reach for the raw state only when the
distinction genuinely matters, such as debugging or the engine overlay.

Which states game code can actually see depends on whether the splash is playing. With it disabled, `'disabled'` is the
only value it will ever read. With it enabled, an `init()` observes `'fadingIn'` and - if it stays alive long enough,
which an `await` makes easy - `'shown'`; its first `update()` after handoff reads `'done'`. `'fadingOut'` is engine
internal: `update()` and `render()` are suspended for the splash's whole duration, so nothing outside the engine runs
while it is the current state.

One error-handling note: ordinary initialization failures make `BT.init()` resolve to `false`, but a splash frame that
throws rejects the returned promise instead - nothing else can settle it, and reporting `false` would hide a renderer
fault. `bootstrap()` catches it and routes it to `onError` like any other init error.

Full behavior - the three gating layers, the loading-screen hold, the palette handoff, and the swallowed skip - is in
[the splash guide](guide-splash.md).

## Default configuration

<Since symbol="defaultConfig" />
<Since symbol="mergeHardwareSettings" />

Import `mergeHardwareSettings` when building custom configure flows outside `bootstrap()` - it merges its argument with
`defaultConfig()` internally, so a partial override is enough to get a full settings object back:

```ts twoslash
import { mergeHardwareSettings } from 'blit386';

const settings = mergeHardwareSettings({ targetFPS: 30 });
```

`defaultConfig()` returns a full `HardwareSettings` object (`320×240` logical, `640×480` drawing buffer, overlay
enabled, WebGPU backend, `16` SFX voices, and other defaults documented in the table above).

## Putting it together

<DemoEmbed demo="game-scene" title="BLIT386 game scene capstone demo" />

## API history

<ApiAvailability page="api/core" />

<PageChangelog page="api/core" />

## See also

<Cards>
  <Card title="API: Overlay" href="/docs/api/overlay">Engine HUD configure flags, style objects, layout math.</Card>
  <Card title="API: Game Loop" href="/docs/api/game-loop">Tick timing, present FPS, Timer.</Card>
  <Card title="API: Camera" href="/docs/api/camera">Global pixel offset for draw calls.</Card>
  <Card title="API: Easing" href="/docs/api/easing">Named easing curves for palette fades.</Card>
  <Card title="API: Core Types" href="/docs/api/core-types">Vector2i, Rect2i, Color32.</Card>
  <Card title="API: Browser Support" href="/docs/api/browser-support">WebGPU support matrix and fallback.</Card>
  <Card title="API: Rendering" href="/docs/api/rendering">Primitives, sprites, text, post-process, frame capture.</Card>
  <Card title="API: Palette" href="/docs/api/palette">Palette setup, presets, effects.</Card>
  <Card title="API: Assets" href="/docs/api/assets">Sprite sheets, bitmap fonts, asset loading.</Card>
  <Card title="API: Audio" href="/docs/api/audio">Bus volume, mute, and the unlock getter.</Card>
  <Card title="Overlay Guide" href="/docs/guides/overlay">Engine HUD subsystem, toggle, layout.</Card>
  <Card title="Post-Process Effects" href="/docs/guides/post-process-effects">Effect chain and tiers.</Card>
  <Card title="Hot Reload Guide" href="/docs/guides/hot-reload">Swap tiers, onHotReload, asset hot-replace, blit386/vite.</Card>
  <Card title="Deprecation Timeline" href="/docs/reference/deprecations">Renamed configure flags and getters.</Card>
</Cards>
