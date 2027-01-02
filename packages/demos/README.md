# BLIT386 Demos

Interactive examples for [BLIT386](https://github.com/blit386/blit386/), a palette-first WebGPU retro engine for
TypeScript.

Each demo shows a different feature of the engine. Source files in `src/` use plain JavaScript with lots of comments
explaining how everything works.

Want to build your own game with the engine? Start with the
[create-blit386](https://github.com/blit386/blit386/tree/main/packages/create-blit386) scaffolder
(`npm create blit386@latest my-game`).

There are 56 demo modules today, covering drawing, palettes, post-process CRT effects, input (pointer, keyboard,
gamepad), audio, seeded randomness, and test hooks. Each demo lives in a single number-free kebab-case file under `src/`
(for example `src/basics.js`). Navigation order comes from `plugins/demo-order.js` (`DEMO_ORDER`), not from filenames.
Most demos import the shared UI kit in `src/shared/` for their on-screen panels and touch controls (see
[Shared UI kit](#shared-ui-kit) below for the five exceptions). During development, Vite serves the matching page at
`/demos/basics.html` (no HTML file is committed; the build wires a shared layout to each script). The default page is a
persistent shell (navigation banner + iframe). The banner's demo selector is a fuzzy-searchable combobox (type to filter
by title). The iframe loads the same demo with `?embed&source`, which runs the canvas, keeps the Twoslash source panel
and the page footer under it, and lets demo swaps discard the engine with the frame. Direct `?embed` URLs (and website
iframes) hide the banner, source panel, and footer for a centered full-viewport canvas.

Hosted site: Browse every demo at [demos.blit386.dev](https://demos.blit386.dev/). Live URLs use a flat, number-free
path per slug, for example `https://demos.blit386.dev/basics`. Older numbered (vintage) URLs such as `/001-basics` still
work: the build writes permanent 301 redirects from every entry in `plugins/demo-vintage-urls.js` (`VINTAGE_URLS`) into
`dist/_redirects`.

To embed a demo in your own page, iframe the `?embed` form - canvas only, no banner, source panel, or footer:

```html
<iframe src="https://demos.blit386.dev/basics?embed" width="640" height="480" allow="clipboard-write"></iframe>
```

Other URL parameters every demo understands: `?seed=N` pins `BT.random` so a run is repeatable (captures use `seed=1`),
`?backend=software` forces the Canvas 2D renderer, and `?nosplash` skips the release-build splash. Production only
allows framing from `blit386.dev` (and `next.blit386.dev`), `vancura.dev`, Framer, and `localhost` - see
[docs/SECURITY-HEADERS.md](docs/SECURITY-HEADERS.md) to add a host.

The demos build on each other in `DEMO_ORDER` where it matters; later pages assume you have seen the ideas from earlier
ones.

Each demo passes a class to `bootstrap()` from `blit386`. Optional `configure()` overrides resolution and FPS; if you
omit it, the engine applies `defaultConfig()` (`320x240` logical, `640x480` canvas, `60` FPS). Every demo still
implements `init()`, `update()`, and `render()`.

The engine draws a unified stats overlay on top of each frame (FPS, target FPS, backend, resolution, demo title). The
overlay body starts hidden; a small bitmap toggle hint sits in the bottom-left corner by default. Press Backquote (`~`)
or tap the bottom-left 17x13 px corner to show or hide the body. Opt into a body that is visible on the first frame with
`isOverlayVisibleAtStart: true`. Immersive demos hide the hint icon with `isOverlayToggleHintVisible: false` (see
`image-output`, `game-scene`, `crt-pipboy`, and `snake-game`); the overlay still toggles with Backquote. Set
`isOverlayToggleEnabled: false` to lock body visibility, or `isOverlayEnabled: false` in `configure()` to disable the
overlay subsystem entirely.

## Demos

Below, each title links to the deployed page (number-free slug). Vintage numbered paths such as `/001-basics` redirect
to these URLs via `VINTAGE_URLS`.

### Drawing Basics

- [hello-world](https://demos.blit386.dev/hello-world) - The classic first program: "Hello, World!" on screen, nothing
  else
- [basics](https://demos.blit386.dev/basics) - Engine basics, lifecycle, bouncing sprite, canvas text
- [basics-enhanced](https://demos.blit386.dev/basics-enhanced) - Enhanced version of the basics demo with optional
  visual effects
- [logo-lowres](https://demos.blit386.dev/logo-lowres) - Logo sprite centered on a tiny 80x60 screen, upscaled 3x to
  240x180 with nearest-neighbor filtering, then wrapped in the Tesla Orava black-and-white CRT stack (scanlines,
  scrolling roll line, flicker, RGB mask, vignette, bloom, and random analog-TV fault bursts) with a shared UI-kit
  status chip naming the current fault. The one demo that turns the engine overlay off entirely
  (`isOverlayEnabled: false`)
- [primitives](https://demos.blit386.dev/primitives) - All primitive drawing: pixels, lines, rectangles
- [colors](https://demos.blit386.dev/colors) - Color32 deep dive: named, HSL, alpha, lerp
- [named-colors](https://demos.blit386.dev/named-colors) - Color32 named registry APIs: resolve, register, update,
  unregister
- [hypercube](https://demos.blit386.dev/hypercube) - Fez-style rotating tesseract wireframe on a 320x320 PICO-8 canvas

### Text and Visual Art

- [fonts](https://demos.blit386.dev/fonts) - Built-in system font with `BT.systemPrint()` and text measurement
- [pixel-art](https://demos.blit386.dev/pixel-art) - Programmatic pixel art with nested loops
- [patterns](https://demos.blit386.dev/patterns) - Mathematical art: spirals, Lissajous, waves, tunnel
- [bitmap-font](https://demos.blit386.dev/bitmap-font) - Load a proportional `.btfont` file and draw rainbow,
  alpha-pulsing, and measured text
- [system-font-glyphs](https://demos.blit386.dev/system-font-glyphs) - Browse every glyph the built-in system font
  covers and click one to copy it to your clipboard

### World Building

- [camera](https://demos.blit386.dev/camera) - Camera scrolling, world vs screen space, mini-map
- [sprites](https://demos.blit386.dev/sprites) - Sprite sheet cells, palette offsets, flip, rotate, scale, pivot,
  stretch
- [nine-slice-panels](https://demos.blit386.dev/nine-slice-panels) - One panel at any size: stretch vs tile, corner
  crop, palette-offset recolor, three-slice bars
- [duck-pool](https://demos.blit386.dev/duck-pool) - Responsive display mode: drag handles widen a tiled pool of rubber
  ducks, `onDisplayResize`, and an HTML label over the canvas
- [pattern-fill](https://demos.blit386.dev/pattern-fill) - Tile one 16x16 PNG across the whole screen, edge tiles
  cropped instead of stretched
- [animation](https://demos.blit386.dev/animation) - Tick-based animation, walk frame cycling, state machines, particles
- [sprite-effects](https://demos.blit386.dev/sprite-effects) - Damage flash, silhouette, ghost, team colors, day/night
- [bunnymark](https://demos.blit386.dev/bunnymark) - Sprite throughput stress test: bouncing bunnies in typed arrays, a
  WebGPU quad cap, a software field that grows past it, and a multi-sheet mode that breaks batches
- [starfield](https://demos.blit386.dev/starfield) - Parallax scrolling starfield
- [tilemap](https://demos.blit386.dev/tilemap) - Grid-based tile world with camera

### Randomness

- [random-basics](https://demos.blit386.dev/random-basics) - Four switchable scenes for the `BT.random` generators the
  other demos do not reach for: `shuffle` versus `shuffleInPlace`, `weighted` loot drops with a live tally, `gaussian`
  scatter against flat `float` scatter, and `direction4` versus `direction8` walkers, with `sign` as their one-axis
  cousin
- [seeded-worlds](https://demos.blit386.dev/seeded-worlds) - Two worlds side by side, each labeled with the seed read
  back from `BT.random.seedValue`. Copy one seed onto the other and the halves become identical, plus a `clone()` versus
  `fork()` stream comparison
- [coordinate-patterns](https://demos.blit386.dev/coordinate-patterns) - An endless scrollable world computed from
  `hash1i` / `hash2i` / `hash3i` that stores zero tiles. Jump thousands of tiles away and back to find it unchanged; the
  layer slider shows terrain ignoring the third coordinate while decorations follow it
- [noise](https://demos.blit386.dev/noise) - `ValueNoise`, `PerlinNoise`, and `SimplexNoise` at matched settings, with
  an octaves slider switching between `noise2D` and `fbm2D`, a terrain or grayscale ramp, and a drift toggle driving the
  3D variants

### Palette System

- [palette-presets](https://demos.blit386.dev/palette-presets) - Six built-in color sets (VGA, CGA, C64, etc.) you can
  load instantly
- [palette-animation](https://demos.blit386.dev/palette-animation) - Change palette entries every tick for instant
  visual effects
- [palette-swap](https://demos.blit386.dev/palette-swap) - Switch the active palette at runtime to change color themes
- [flurry](https://demos.blit386.dev/flurry) - Retro screensaver: particle physics and palette animation (port of macOS
  Flurry)
- [palette-cycling](https://demos.blit386.dev/palette-cycling) - Classic retro color rotation using palette cycling
- [palette-fade](https://demos.blit386.dev/palette-fade) - Smooth color transitions and flash effects with palette fade
- [palette-exposure-fade](https://demos.blit386.dev/palette-exposure-fade) - Side by side: the plain fade against the
  camera-style exposure fade, on one palette
- [hdr-headroom](https://demos.blit386.dev/hdr-headroom) - Find out how much brighter than white your screen can go,
  with `palette.setIntensity()` and a square that vanishes at the limit. Needs an HDR screen

### Putting It All Together

- [image-output](https://demos.blit386.dev/image-output) - Frame capture as a download or a Blob, at output or display
  size
- [game-scene](https://demos.blit386.dev/game-scene) - Capstone: tilemap ground, patterns, sprites, camera, animation,
  frame capture, and looping background music with a real intro/loop point in one scene
- [raycasting](https://demos.blit386.dev/raycasting) - Wolfenstein-style first-person maze: one DDA ray per screen
  column, palette distance shading, a minimap, and a gentle CRT chain
- [neon-patrol-hdr](https://demos.blit386.dev/neon-patrol-hdr) - Side-scrolling shooter whose shots, sparks, and enemy
  lights outshine white while the city stays calm. Made for an HDR screen

### Input

- [pointer-basics](https://demos.blit386.dev/pointer-basics) - Mouse position, delta, scroll wheel, and four pointer
  buttons (A/B/C/D) on slot 0 with a live crosshair, button indicators, and a wheel-driven scroll bar
- [pointer-paint](https://demos.blit386.dev/pointer-paint) - Multi-touch finger painting using all four pointer slots
  (mouse + up to three touches), with edge-triggered clear / brush-cycle on right and middle click
- [pointer-drag-flick](https://demos.blit386.dev/pointer-drag-flick) - Drag-and-flick physics: grab one of three
  bouncing balls, release with `pointerDelta` as launch velocity. Multi-touch grabs one ball per finger. Throws and wall
  bounces play synthesized whoosh/thud sound effects.
- [keyboard-input](https://demos.blit386.dev/keyboard-input) - Keyboard face buttons for two players (`BT.BTN_UP` …
  `BT.BTN_SELECT`), raw `BT.isKeyDown` / `BT.isKeyPressed` (optional tick repeat) / `BT.isKeyReleased`, and typed text
  via `BT.inputString`
- [keyboard-diagnostic](https://demos.blit386.dev/keyboard-diagnostic) - Full on-screen keyboard layout with press /
  hold / release color feedback; use to verify fast taps on high-refresh displays
- [snake-game](https://demos.blit386.dev/snake-game) - Grid snake with walls, food, keyboard, D-pad, and swipe steering,
  PipBoy-style CRT post-processing, synth SFX on eat/game-over, and a looping background music track
- [input-map-remapping](https://demos.blit386.dev/input-map-remapping) - Runtime face-button remapping with
  `BT.inputMap` / `BT.inputMapReset` (defaults, custom OR keys, clearing a binding); complements `keyboard-input`
- [gamepad-input](https://demos.blit386.dev/gamepad-input) - Tiny hover-pod playground showing gamepad connect status,
  analog sticks, triggers, and face button masks (`BT.BTN_A | BT.BTN_B`) with `BT.getAxis` / `BT.isGamepadConnected` /
  `BT.gamepadCount`
- [any-input](https://demos.blit386.dev/any-input) - "Press any key" gate plus `BT.isAnyKeyPressed` (with tick repeat),
  `BT.isAnyKeyReleased` versus per-key `BT.isKeyReleased`, and `BT.isAnyButtonDown` / `Pressed` / `Released` for four
  gamepad slots, with an event log

### Accessibility

- [reduced-motion](https://demos.blit386.dev/reduced-motion) - Perspective warp starfield whose speed, streaks, screen
  shake, and blinking lamp each damp when `prefers-reduced-motion` is on, with a live `onReducedMotionChange` counter
  and a key that forces the mode

### Post-Process Effects

- [crt-pipboy](https://demos.blit386.dev/crt-pipboy) - Faux Fallout terminal with the full CRT stack (barrel, scanlines,
  mask, bloom, glitch state machine) built from individual decomposed effects
- [crt-toggle](https://demos.blit386.dev/crt-toggle) - Toggle the entire `BT.preset.crtPipBoy()` CRT stack on and off at
  runtime - auto-switches between clean and CRT output every two seconds

### Audio

- [audio-basics](https://demos.blit386.dev/audio-basics) - Loading clips with `AudioClip.load()`, playing SFX on a key
  press and a pointer click with volume/pitch/pan variation, and the `BT.isAudioUnlocked` first-gesture prompt;
  `isOverlayAudioMetersEnabled` shows live bus-level meters and a voice-count readout in the overlay
- [synth-toy](https://demos.blit386.dev/synth-toy) - Procedural chip-tune SFX built entirely with `AudioClip.synth()`:
  six keyboard-triggered presets (jump/pickup/explosion/laser/hit/blip) via `BT.synthPreset`, plus a randomize key that
  rolls a fresh `SynthParams` object to show off waveform, envelope, pitch-sweep, and noise-mix variation; also opts
  into the overlay's live audio meters via `isOverlayAudioMetersEnabled`
- [music](https://demos.blit386.dev/music) - Crossfading between two looping tracks with two different `BT.musicPlay()`
  fade profiles, plus a third track demonstrating a seamless `loopStart`/`loopEnd` region after a one-time intro
- [audio-buses](https://demos.blit386.dev/audio-buses) - Mixer bus control: draggable `main`/`music`/`sfx` volume
  sliders, per-bus mute toggles that preserve the stored volume, and an alert button that ducks the music bus with
  `BT.audioVolumeSet()`

### Testing

- [test-state](https://demos.blit386.dev/test-state) - Live `BT.testState()` snapshot (`ticks`, `backend`, `state`,
  `error`) and `BT.ticksReset()`, which sends `BT.ticks` back to zero while the game's own score stays put

## Shared UI kit

All on-screen demo UI - panels, labels, captions, tooltips, key-value rows, checkboxes, pips, buttons, sliders, meters,
a virtual touch D-pad, swipes, and tap zones - comes from a small shared kit in `src/shared/`. It is imported by 50 of
the 56 demos. Six demos are deliberate exceptions: `flurry` (an immersive screensaver with no demo HUD, only the engine
overlay), `hello-world` (a bare-bones starter kept as a minimal reference, with no demo UI at all), `hypercube` (a
full-canvas tesseract with no shared UI kit), `logo-lowres` (a full-canvas showcase with no demo HUD), `pattern-fill` (a
full-screen tiled pattern with no demo HUD), and `duck-pool` (its only label is an HTML element over the canvas, on
purpose):

| File | What it provides |
| --- | --- |
| `ui.js` | The single entry point demos import: `applyTheme()` and the `ui` object |
| `ui-core.js` | Immediate-mode context: layout anchors, pooled draw commands, the debug overlay and `/shots` snapshot |
| `ui-input.js` | Pointer and hit-test state that `ui-core.js` builds on |
| `ui-widgets.js` | Panels, labels, captions, tooltips, key-value rows, checkboxes, pips, buttons, sliders, meters |
| `ui-theme.js` | `applyTheme(palette)` - installs the 12 shared UI colors (slots 240-251 by default) and builds the panel, button, meter, and tooltip nine-slices from them; also `THEME_OVERLAY_STYLE` and `THEME_OVERLAY_AUDIO_METER_STYLE` for `configure()` |
| `ui-dpad.js` | The virtual touch D-pad (`ui.dpadWidget()`, `ui.dpad.isDown` / `ui.dpad.isPressed`) |
| `key-names.js` | `keyLabel(code)` - short on-screen names for `KeyboardEvent.code` strings |
| `ui-gestures.js` | Swipe recognition (`ui.swipe()`) and invisible tap zones (`ui.tapIn()`) |
| `ui-lint.js` | The `/shots` layout lint rules (`overlap`, `out-of-display`, `margin`) |
| `canvas-sprites.js` | `registerCanvasColors()` and `canvasToImage()` - turn art drawn on an offscreen canvas into a palette-indexed sprite sheet |
| `crt-glitch.js` | Shared TV-fault constants and glitch state machine, the PipBoy CRT stack, and the reduced-motion-aware CRT chain helpers |
| `resize-band.js` | `createResizeBand()` - wraps the canvas in a band with left and right drag handles for demos using the responsive display mode; also the pure `clampBandWidth()` and `pickScale()` |
| `neon-patrol-city.js`, `neon-patrol-audio.js` | The background and the sound of the `neon-patrol-hdr` demo, kept out of its file because neither is its lesson |
| `post-process-backend.js` | `isAvailable()`, plus `SOFTWARE_FALLBACK_LINES` (one label per line) and the one-line `SOFTWARE_FALLBACK_NOTE`, for effect demos that need WebGPU |

The kit is immediate mode: a demo declares its widgets every frame inside `render()`, and each widget answers a click, a
tap, or its bound key on the spot. Because every action is reachable by tap as well as by key, the demos are usable on a
phone without a keyboard.

## Demo shots

`/shots` (built into every deploy, `noindex`, so both `demos.blit386.dev/shots` and `next.demos.blit386.dev/shots`)
shows pixel-perfect captures of every demo at deterministic moments, with the shared UI kit's layout lint. Captures are
generated on the dev server and committed under `public/shots/` with `pnpm run capture:shots -- --all` (or `--changed`,
or `--demos basics,sprites`). After a clean run the script also deletes `.png` files in the captured demos' folders that
the new manifest no longer lists, such as the image of a renamed pose; review them in `git status` before committing.

In dev, the page itself has capture controls; in a build it is a read-only gallery. Keyboard: `?` lists everything.

The site index, [demos.blit386.dev](https://demos.blit386.dev), is the public face of the same captures: one tile per
demo (its first clean pose), each a link that opens the demo. It reuses the gallery code without the review features and
is regenerated by the same `capture:shots` run, so a new demo appears there once its PNGs are committed. Poses live in
`_shots/poses.js`, lint rules in `src/shared/ui-lint.js`. The `/demos-shots` skill walks the workflow.

## Browser and Renderer

The BLIT386 splash plays on [demos.blit386.dev](https://demos.blit386.dev) and in any local production build
(`pnpm run build && pnpm run preview`), because those read as release builds. It does not play under `pnpm run dev`,
where the `blit386()` Vite plugin marks the build as development. Add `?nosplash` to any demo URL to skip it.

BLIT386 uses two backends (WebGPU and Canvas 2D software). The default path is WebGPU (indexed framebuffer, full
post-process chain, CRT presets, and related demos). If WebGPU is unavailable or fails to initialize, the engine
automatically switches to a Canvas 2D software renderer. There is no on-canvas banner for this: the engine logs
`[BT] WebGPU unavailable, falling back to software renderer` to the browser console, and the engine overlay reports the
active backend in its status row (for example `software|320x240`). Demo code can query the same value at runtime with
`BT.activeBackend` (`'webgpu'` or `'software'`). You can force software mode with the `?backend=software` query on a
demo URL, or with `HardwareSettings.backend: 'software'` in a demo's `configure()`.

Most demos run in software mode for core drawing (sprites, primitives, palette, input). Post-process and fullscreen
effect stacks (for example the CRT demos) need WebGPU; effect-heavy demos skip those stacks in software mode and show an
on-screen note while the rest of the scene keeps running.

WebGPU support (for the full experience) is typical in:

| Browser | Version | Notes |
| --- | --- | --- |
| Chrome/Edge | 113+ | Enabled by default |
| Firefox | 141+ (Windows) | Enabled by default; 145+/147+ on macOS; Nightly on Linux; Android Nightly needs a WebGPU blocklist override, or it falls back to software |
| Safari | 26+ | Enabled by default; Safari 18-25 available via Feature Flags |

## Engine documentation

These demos are thin wrappers around the library. For complete behavior, APIs, and internals, read the full docs at
[blit386.dev](https://blit386.dev):

- [Engine README](https://github.com/blit386/blit386/blob/main/packages/blit386/README.md) - overview, features, getting
  started with `bootstrap()`, and the index of API pages
- [Input](https://blit386.dev/docs/guides/input) - pointer slots, keyboard, gamepad, remapping
- [Post-process effects](https://blit386.dev/docs/guides/post-process-effects) - pixel vs display tiers, presets,
  writing effects
- [Bitmap fonts](https://blit386.dev/docs/guides/bitmap-fonts) - `.btfont` format and tooling
- [Testing](https://blit386.dev/docs/reference/testing) - unit, integration, and visual tests
- [Performance testing](https://blit386.dev/docs/performance/testing) - benchmarks and the local baseline/compare
  workflow
- [Software fallback smoke matrix](https://blit386.dev/docs/performance/smoke-matrix) - manual backend coverage notes

## How to Run

The demos run against the engine source in this monorepo's pnpm workspace, so clone the whole repository. See
[docs/EXTERNAL-DEVELOPER-SETUP.md](docs/EXTERNAL-DEVELOPER-SETUP.md) for the full setup guide.

Once the workspace is ready:

```bash
pnpm install
cd packages/demos
pnpm run dev
```

The dev server does not open a browser; go to `http://localhost:5173/` yourself for the demo sheet, the same index the
public site shows. Every demo is served at `http://localhost:5173/demos/<slug>.html`. Vintage numbered paths redirect to
the current slug in both dev (301 from the Vite plugin) and production (`dist/_redirects`). For the public build, open
the flat URLs on [demos.blit386.dev](https://demos.blit386.dev/).

Editing a demo's `src/<slug>.js` file usually avoids a full page reload: a method-only edit (`render()`/`update()`)
keeps state in place, while an edit to `init()` or the constructor re-initializes the demo instead. A `configure()`
hardware-setting change still forces a full reload - see [CLAUDE.md](CLAUDE.md#hot-reload) for the full tier breakdown.

## Adding a demo

Run the `/demos-new` skill, or follow the checklist in
[`.claude/rules/file-structure.md`](.claude/rules/file-structure.md) ("Beside the file"). `pnpm run check:demo-registry`
confirms everything agrees; `pnpm run preflight` runs every gate.

## Social metadata and OG images

Every demo page ships a full social head block: a meta description, `rel=canonical`, favicon links, OpenGraph tags, and
a `SoftwareApplication` JSON-LD block. It is assembled by `plugins/social-meta.js` and rendered into
`_partials/layout.html` through the `{{socialMeta}}` placeholder. All URLs in it are absolute and channel-aware, so the
`next` preview deploy never advertises production URLs.

The description comes from a **required** `@description` tag in each demo's header comment:

```js
// @description Classic retro color rotation with BT.paletteCycle: rotate palette slots to make a still image flow.
```

One line, 60-104 characters, ending in a period, within the first 2000 bytes of the file. `pnpm run check:demo-registry`
enforces every one of those rules, so a new demo cannot ship without one.

The site index, and any demo without a card, uses `public/social/og-default.png`: a collage of committed captures.
Rebuild it with `pnpm run capture:og-default` while `pnpm run dev` is running (needs Google Chrome).

Each demo also has a 1200x630 OpenGraph card committed under `public/social/og-<slug>.png`. Cards are captured by hand,
never in CI, and need Google Chrome installed and `ffmpeg` on `PATH`. `pnpm run check:demo-registry` fails if a demo's
card is missing - a new demo cannot ship without one, even though capturing stays a manual step.

**After changing a demo, re-capture its card.** Build, serve, then capture that one slug:

```bash
pnpm run build
```

```bash
pnpm run preview
```

Then, from a second terminal (check the port `preview` printed - it falls back to 4174 and up when 4173 is taken):

```bash
pnpm run capture:og -- <slug> --force --base-url http://localhost:4173
```

Two things to know:

- **`--force` is required.** Without it the script skips every slug that already has a card, so it silently does
  nothing.
- **It must be `preview`, not `dev`.** `--base-url` has to serve flattened, extensionless URLs - production, the `next`
  channel, or `pnpm run preview`. The dev server routes demos at `/demos/<slug>.html` and will not work.

The card shows the frame at the first pose of the demo in `_shots/poses.js` (also the site-index tile), seeked with
`BT.renderAt` with the random stream pinned by `?seed=1`, so the result does not depend on how fast your machine is.
Look at the PNG before committing it. If the frame is unrepresentative (too dark, caught mid-transition), change that
demo's first pose `at`; if the framing is the problem, set `// @ogScale fit` or `// @ogScale integer` in the demo header
instead.

Swap the slug for `--all` to redo every card. The default `auto` scaling takes a whole-number factor when that already
fills the card and fills the frame otherwise. Because PNGs do not delta-compress in git, prefer re-capturing only what
changed over re-running `--all --force`.

## Community

- [Discord](https://discord.gg/tC2wGt88Uj)
- [GitHub Discussions](https://github.com/blit386/blit386/discussions)
- [Bluesky](https://bsky.app/profile/blit386.bsky.social)
- [Mastodon](https://mastodon.gamedev.place/@blit386)

## Credits

- [Departure Mono](https://departuremono.com) by Helena Zhang - font used in the demo navigation banner, licensed under
  the [SIL Open Font License](public/fonts/DepartureMono/LICENSE)
- [PragmataPro](https://fsd.it/shop/fonts/pragmatapro/) by Fabrizio Schiavi - a commercial font. The 14 px bitmap copy
  in `public/fonts/` is used here with the author's permission, and the ISC license does not cover it. To use
  PragmataPro in your own project, get your own license.
- `public/sprites/mushroom-cloud.png` - AI-generated: I made it with [Retro Diffusion](https://www.retrodiffusion.ai)
- `public/sprites/test.png` (the rock) - an old test file whose source and license I do not know. The ISC license does
  not cover it, and I am going to replace it.
- The duck pool sprites (`public/sprites/duck-pool/`) and most of the other demo art are my own work

## License

ISC
