# Changelog

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/reference/changelog, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

All notable changes to blit386 are documented here, in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) style,
reverse-chronological, newest first. Categories: Added, Changed, Deprecated, Removed, Fixed, Security. Breaking changes
are called out explicitly within their category.

This page is editorial - release highlights and migration notes, not an exhaustive diff. For per-symbol version history
(exactly when a given class, method, or getter shipped) see the availability table and changelog on each `api/*` and
`guides/*` reference page, or [GitHub Releases](https://github.com/blit386/blit386/releases) for the full PR-by-PR
notes, including dependency bumps and CI changes omitted here for brevity.

## Unreleased

### Added

- `blit386`: palette colors can be brighter than white on an HDR screen. Return `isHDREnabled: true` from `configure()`,
  then call `palette.setIntensity(slot, 4)` for four times the light of the authored color (`1` to `100`, default `1`).
  `palette.getIntensity(slot)` reads it back, and the new getter `BT.isHDRActive` tells you whether the engine boosts
  those slots right now. Intensities are copied, saved to JSON, cycled, swapped, and faded along with the colors. It
  needs WebGPU, a browser that accepts an HDR canvas, and an HDR screen; everywhere else players see the authored
  colors, and so does every frame capture. With the setting on, the page cannot show through the canvas on WebGPU, and
  on a screen without HDR stacked display effects can look slightly different. Games that do not opt in look as before.
  See [HDR intensity](api-palette.md#hdr-intensity), [HDR canvas](api-core.md#hdr-canvas), and
  [Choosing intensities](guide-palette.md#choosing-intensities).
- `@blit386/kit`: the palette guide, the `use-palette` and `animate-the-palette` skills, and the `blit-api-names` rule
  cover HDR intensity: the setting, `setIntensity` and `getIntensity`, `BT.isHDRActive`, which values to start from, and
  that a game must look right without HDR. The `add-crt-effect` skill explains when to use it instead of `Bloom`.

### Fixed

- `blit386`: a frame capture could come out garbled, or fail, when the game was resized and the next capture started
  before the first one was finished. Each capture now keeps its own size.

## 1.10.2 - 2026-12-23

### Changed

- `blit386`: `RGBMask`, and with it the `crtPipBoy` preset, has a new shader written from scratch. The options are the
  same. The stripes look a little softer, and the dark horizontal cell borders and staggered columns are gone.

### Fixed

- `blit386`: the package now ships `THIRD-PARTY-NOTICES.md` with the MIT licenses of `magic-string`, `acorn`, and
  `@jridgewell/sourcemap-codec`, which are bundled into `blit386/vite`. It also credits the shaders the CRT effects come
  from.
- `blit386`: the old `RGBMask` shader closely matched one that states no license, so the ISC license may not cover that
  effect in versions 1.0.3 to 1.10.1. The new shader replaces it.

### Security

- `@blit386/kit`: `blit bundle` now parses HTML with `parse5` 8.1.1, which fixes a denial of service in 7.3.0
  ([GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84)).

## 1.10.1 - 2026-12-21

### Fixed

- `@blit386/kit`: the `import-a-chat-game` skill no longer mentions the 4:3 canvas sizes of the old chat prompt; the
  prompt now asks for a screen whose width follows the window.

## 1.10.0 - 2026-12-11

### Changed

- `@blit386/kit`: the two always-on rules (`blit-api-names`, `blit-integer-coords`) now carry a descriptive one-sentence
  description instead of a short label.
- `create-blit386` and `@blit386/kit`: the comments in the starter game and the `blit clean` skeletons now use the
  imperative instead of "we".
- `create-blit386`: a new game's `package.json` now asks for `@biomejs/biome` `^2.6.7` instead of `^2.5.7`, so it
  installs the Biome 2.6 line its `biome.json` is written for.

### Added

- A responsive display mode for games that should fill a wide space, such as a full-width band or an embed. Return
  `responsiveDisplay: { height }` from `configure()` (plus an optional `minWidth` and `maxWidth`) instead of
  `displaySize`. The logical height stays fixed, and the width follows the canvas's parent element at a whole-number
  pixel scale. When the parent resizes, the engine waits for it to settle, rebuilds its render targets, overlay layout
  and pointer mapping, and calls the new optional `IBTDemo.onDisplayResize(size)` hook. Games that do not opt in behave
  as before. See [Responsive display](api-core.md#responsive-display).
- `@blit386/kit`: the basics guide now covers the responsive display mode, including what a game must recompute in
  `onDisplayResize`.
- `create-blit386`: the starter game keeps its size-dependent setup in one `layout(size)` method and carries a
  commented-out responsive-display alternative (`configure()` plus `onDisplayResize`) beside the fixed-size
  `configure()` example. A new game is still fixed-size until you uncomment it.
- A valueless `?nooverlay` URL flag switches the engine overlay off for that page load (no toggle hint, no bar, no
  toggle input), so a page embedding an unedited game can hide it from the URL alone. An explicit `isOverlayEnabled`
  from `configure()` still wins, the same way `isSplashEnabled` wins over `?nosplash`. See [Overlay](guide-overlay.md).
- `@blit386/kit`: the basics guide and the `show-debug-overlay` and `test-the-game` skills mention the new `?nooverlay`
  URL flag.

### Fixed

- A browser without a usable WebGPU adapter (no GPU, WebGPU switched off, a VM, headless Chrome under Lighthouse) no
  longer fills the console with errors before the game starts on the software renderer. Those messages are now warnings,
  since the fallback means nothing failed. A render size too large for the GPU and a lost GPU device are still errors.
- `bootstrap()` no longer calls `canvas.focus()` inside a cross-origin iframe before the visitor has interacted with it.
  Chrome blocks that call and logs a permissions-policy violation (`focus-without-user-activation`) as a console error.
  Clicking the canvas focuses it as before, and top-level and same-origin pages still get the canvas focused on start.
- A game now starts in a page that blocks gamepad access, such as the Claude.ai artifact preview. Its Permissions Policy
  made `navigator.getGamepads()` throw, and the engine stopped at init with "Initialization Failed". Gamepads now read
  as disconnected, one console warning says why, and keyboard and pointer keep working.
- A sprite sheet or font image from another site than the page no longer stops the game with a raw browser error about a
  tainted canvas. Images now load with CORS, so a host that sends CORS headers (jsDelivr, GitHub raw) works. An image on
  any other host now fails while it loads, even when the sheet is never drawn, and the error names the image and says to
  send CORS headers, move the image to the page's own site, or embed it as a `data:` URL.
- A page where `matchMedia` throws or returns `null` no longer shows "Initialization Failed" over a game that keeps
  running. The game starts with one console warning, later preference changes are not reported, and
  `BT.isReducedMotionPreferred` reads as not preferred. The game loop now starts only after wake lock, orientation and
  reduced motion attach, so a failure in any of them can never leave a game running under the error panel.
- `@blit386/kit`: the assistant hooks in a game now work on Windows without Git Bash. Claude Code's guards, formatter,
  and session bootstrap were `sh` commands, which PowerShell cannot run, so every tool call showed a hook error and
  nothing was guarded. They now start Node directly, cover the PowerShell tool as well as Bash, and block the call when
  a guard cannot run (Claude Code 2.1.295 or newer). Codex gets a Windows form of each hook command (a Codex from late
  July 2026 or newer), and the session bootstrap for Claude Code, Codex, Gemini CLI, and OpenCode is a Node script,
  `session-start.cjs`, in place of `session-start.sh`. Run `npx blit agents sync` in an existing game to get them; the
  old `session-start.sh` files can then be deleted. In Codex, open `/hooks` afterwards and approve the hooks again,
  since their commands changed.
- `@blit386/kit`: the shell guard now reads a PowerShell line continuation. A destructive git command split over two
  lines with a backtick was let through.
- `@blit386/kit`: a failed install at session start now shows the last lines the package manager printed, and the
  checkup also runs in a game Bun installed on Windows.
- `@blit386/kit`: `npx blit agents add` into a game that already has an `opencode.json` or `.mcp.json` now writes it the
  way the game's formatter expects.
- `create-blit386`: a new game passes its own `format:check` whichever package manager made it. With npm, yarn, or bun
  one skill file came out wrapped differently than Prettier wants, and a game with OpenCode had an `opencode.json` Biome
  wanted to reformat, so the check (and the optional CI workflow) failed on a game nobody had touched yet.
- `create-blit386`: flags typed without the `--` npm needs (`npm create blit386@latest my-game --ts`) are no longer lost
  under npm 10 and 11. `--ts`, `--agent`, `--no-install`, and `--no-git` are read back from what npm hands over, with
  `--agent` before or after the folder name, once or repeated. `--yes` still needs the `--`, because npm has a `--yes`
  of its own.
- `create-blit386`: a folder name Windows cannot create (`my:game`, `what?`, `aux`, a name ending in a dot), anywhere in
  the path, now gets a plain message asking for a different name, in place of a raw `ENOENT ... mkdir` error.

## 1.9.2 - 2026-11-27

### Added

- Docs: a new guide, [One HTML File, No Install](guide-single-file.md), makes the no-install path official. One HTML
  file imports the engine from jsDelivr at an exact version and runs with no Node, npm or bundler, which suits chat apps
  and plain editors. The guide covers the canvas id, what works and what does not, and when to move to
  `npm create blit386`. Every lockstep bump rewrites the pinned version, `bump:check` fails while it is stale, and CI
  boots the built engine from a plain HTML page to catch a build change that would break this path.
- `@blit386/kit`: `blit bundle --single` gets three options for compo and jam entries. `--engine cdn` leaves the engine
  out of the file and imports the exact installed version from jsDelivr, then prints two sizes: the game alone and the
  game plus the engine. `--out <name>.html` names the file inside `dist/`, and `--title` sets the page title. A new kit
  page, `docs/shipping-to-a-compo.md`, covers the options and why the splash still plays (turn it off in `configure()`).
- `@blit386/kit`: a new skill, `import-a-chat-game`, moves a one-file game made in a chat app (a `game.html` that
  imports blit386 from jsDelivr) into a scaffolded project. The coding agent copies the module into `src/game.js`,
  switches the import to `'blit386'`, keeps the project's own page and canvas, and leaves the original file untouched.

### Fixed

- A post-process effect whose first `BT.effectAdd` failed (for example, its shader did not compile) no longer leaks a
  screen-sized GPU texture. `BT.effectClear` and engine shutdown now free it even though no effect was ever added.
- The overlay's primitive vertex count on the software backend no longer counts a `BT.drawRect`, `BT.drawRectFill`, or
  `BT.clearRect` with zero or negative width or height. Nothing was drawn for such a rect on either backend, but the
  software count was higher than WebGPU's for each one (12 vertices for an outline, 6 for a fill).

## 1.9.1 - 2026-11-26

### Added

- `@blit386/kit`: `blit bundle --single` exports a game as one offline HTML file, `dist/bundle.html`, that a player can
  open straight from disk. The production build is minified, and every file in `public/` except hidden dotfiles is
  embedded. Sprites, sounds and bitmap fonts loaded with `fetch` or an image's `src` work offline without code changes.
  The command rejects what it cannot embed (external scripts and stylesheets, `srcset`, `<base>`, a CSP meta tag, and
  local `<link>` files other than stylesheets, icons and preloads, or an SVG `<use>` of another file) instead of writing
  a broken file. Other files in `dist/` are left alone. The generated README and the `share-the-game` skill explain when
  to share one file instead of the `dist/` folder.
- `create-blit386`: an AI agent that runs `npm create blit386` now gets its own assistant files. With no interactive
  terminal, the scaffolder reads the variable the calling agent sets in its shell (Claude Code, Cursor, Codex, GitHub
  Copilot, Gemini CLI, OpenCode) and sets that assistant up, never when `CI` is set; before, it chose no assistant. A
  new `--agent <names>` flag names assistants outright (comma-separated or repeated) and overrides both the detection
  and the questions. The next steps end by asking for a new assistant session in the game folder, since that is where
  hooks and the docs server load from.
- `@blit386/kit`: new games get `docs/local-model.md`, which explains how to run the assistant on a model on your own
  computer with Ollama and `ollama launch claude`, using Inkling 2 Mini, the small model it was tested with - what
  worked, what did not, the hardware it needs, and why the safety hooks matter more with a small model.

### Changed

- `@blit386/kit`: `AGENTS.md` now tells an assistant where to look things up, in order: the matching skill and the local
  `docs/`, then the `blit386-docs` docs server (`search_docs`, then `get_doc_page`), and only then `node_modules` -
  `blit386.d.ts` for an exact signature, never the minified engine bundle. The `ask-the-docs` and `add-crt-effect`
  skills and the always-on API-names rule say the same. Before, the docs server was one option among several, and a
  small local model asked to add a CRT look read the bundle 27 times and never asked the docs. `docs/local-model.md` now
  starts Claude Code with `ENABLE_TOOL_SEARCH=false`, since a small model never loads the docs tools Claude Code
  otherwise hides behind its tool search.

### Fixed

- A new TypeScript game passes `npm run typecheck` again. The engine's types use WebGPU names such as `GPUDevice` and
  `GPUTextureView`, but on TypeScript 5 a game never got their definitions, so a fresh `create-blit386 --ts` project
  failed with 25 errors inside `blit386.d.ts`. `blit386` now depends on `@webgpu/types` and points TypeScript below 6.0
  at a type entry that loads it, so a game that writes its own `Effect` gets the real GPU types with no `tsconfig.json`
  change and no `skipLibCheck`. TypeScript 6 already declares WebGPU itself and keeps the plain type file.

## 1.9.0 - 2026-11-23

### Added

- Dev builds get `window.__btOverlayRows`, a readout of the demo overlay rows the last frame drew, with the display
  position of each label. A script or an agent can compare the string a demo shows with what its code says instead of
  reading pixels. Not part of the `BT` API. See
  [Reading the drawn rows in a dev build](guide-overlay.md#reading-the-drawn-rows-in-a-dev-build).
- Dev builds get `window.__btInputTrace`, a recorder of which pointer, key and gamepad edges each `update()` and each
  rendered frame saw, plus the pointer delta and wheel total. Start it, play, stop it, and count presses per clock
  instead of wrapping `BT` methods. Not part of the `BT` API; until started, the game loop only checks one flag per
  update and per frame. See [Tracing input edges in dev builds](guide-input.md#tracing-input-edges-in-dev-builds).
- For contributors: input fixes that depend on the display's refresh rate are now covered by tests that run the real
  engine loop at 60, 120 and 144 Hz, instead of a hand check on a 120 Hz screen. A test-only harness boots the engine
  with a fake canvas, controls the frame clock, and sends pointer, wheel, keyboard and gamepad input between frames. It
  is not shipped in the package and changes nothing for games. See
  [Refresh-rate tests](reference-testing.md#refresh-rate-tests).
- `@blit386/kit`: `blit play` takes `drag:<x1>:<y1>:<x2>:<y2>:<ms>` and `wheel:<dy>` / `wheel:<dx>:<dy>` steps, so an
  agent can test drag and scroll input. Steps are checked before a browser opens, so a typo fails at once. The game sees
  only `<dy>`: `BT.pointerScrollDelta` is vertical.
- `@blit386/kit`: `blit doctor` warns when the installed Vite is older than the `vite` peer range the installed
  `blit386` declares, since asset hot reload needs Vite's `hotUpdate` hook. It stays quiet when Vite is not installed.

### Changed

- Behavior change: `BT.paletteFadeExposure` now throws for a `NaN` `highlightLead` instead of silently using the default
  of `0.5`. Leave the option out for the default; `Infinity` and out-of-range numbers still clamp.
- Behavior change: a fractional `.btfont` `lineHeight` or `baseline` (such as `9.5`) is truncated to whole pixels
  (minimum 1), so the pen never lands on a fractional pixel. Whole values load exactly as before.
- Behavior change: `BT.loadingAssetsCount` now includes in-flight bitmap font loads (`BitmapFont.loadingCount`), so a
  loading screen no longer reports "done" while a `.btfont` is still loading. `BitmapFont.load` also gives up with an
  error after 15 seconds without data from the `.btfont` request instead of hanging forever, the same idle limit
  `AudioClip.load` already had.
- Behavior change: loading a sprite whose image the browser cannot read through a 2D canvas (canvas limit reached or
  canvas access blocked) now throws a clear error instead of a bare `TypeError`.
- `Palette.set` copies the color into the slot's existing entry, so a `Color32` from `Palette.getRef` keeps pointing
  into the palette after the slot is set. It used to be replaced, and later writes to the held reference were lost.
- `AudioClip.load` keeps the browser's own decode failure as the `cause` of its "couldn't decode" error.
- `AudioClip.synth` throws the friendly pitch sweep error for a `null` `pitchSweep` (easy to get from JSON) instead of a
  raw `TypeError`.
- Behavior change: a `.btfont` `texture` path is resolved like `Image.src` instead of joined to the font's folder, so a
  rooted path such as `/fonts/atlas.png` loads from the site root rather than requesting `fonts//fonts/atlas.png`. An
  absolute texture URL on another site now throws an `AssetLimitError` for a font loaded from a folder too (it used to
  fail as a missing file). A rooted path points at the site root, not your Vite `base`. See
  [Bitmap fonts](api-assets.md).
- Behavior change: reading `BT.displaySize`, `BT.drawingBufferSize`, or `BT.outputSize` before `BT.init()` returns the
  configure default (`320×240`, `640×480`, `640×480`) instead of `(0, 0)` or `null`. `BT.camera`, `BT.pointerPos()`, and
  `BT.pointerDelta()` return a new vector before init (and for an out-of-range slot), so writing to it no longer throws.
  `BT.inputMap()` called before `BT.init()` is now kept instead of being wiped when `init()` seeds the keyboard layout.
  `BT.musicPlay()` and `BT.musicStop()` reject a non-finite `volume`, `fadeMs`, or `overlap` before init and while the
  clip is still loading, the same as after. The full table is in [Before `BT.init()`](api-core.md#before-btinit).
- Behavior change: `BT.randomSeed`, `new Random(seed)`, `random.seed()`, the `BT.synthPreset` factories, and the
  `ValueNoise` / `PerlinNoise` / `SimplexNoise` constructors and `seed()` throw a `RangeError` when the seed is not a
  finite number. `NaN`, `undefined`, `Infinity`, or a seed parsed from bad text used to become seed `0` silently, so
  every bad seed produced the same world. Omitting the seed still works (time-seeded for `Random`, `0` for noise and
  presets). See [Random](api-random.md).
- Behavior change: `PerlinNoise` 1D and 2D samples now reach about `-1` and `1`, as documented. `noise1D` / `fbm1D`
  stayed within `±0.5` and `noise2D` / `fbm2D` within about `±0.66`, so a threshold such as `noise2D(x, y) > 0.7` never
  fired and terrain came out flatter than designed. 1D output is now twice as large and 2D about 1.5 times, so seeded
  Perlin worlds keep their shape but change amplitude; 3D and `ValueNoise` / `SimplexNoise` are unchanged. Perlin fBm
  stays narrower than a single octave (about `±0.8` in 1D, `±0.65` in 2D). See [Random](api-random.md#pattern-noise).
- `blit386` now declares an optional peer dependency on `vite` `>=6.4.6`. Vite 6.0 is the first version that calls the
  `hotUpdate` hook the `blit386/vite` plugin uses for asset hot reload. Engine-only projects without Vite see no
  warning. A project on an older Vite is now told: pnpm and yarn warn, and npm may refuse to install until Vite is
  upgraded, instead of asset edits silently being ignored on Vite 5.
- Loading a sprite sheet no longer keeps an unused full-size `ImageBitmap` in memory (16 MB for a 2048x2048 sheet) or
  decodes the image a second time. Drawing already required an indexed sheet, so that bitmap was never uploaded.
  Behavior change: `SpriteSheet.getTexture()` now throws for a sheet that was never indexized instead of building an
  RGBA texture the sprite shader could not draw. Games that call `loadIndexed()` or `indexize()` are unaffected.
- Behavior change: the system font no longer has 14 blank "reserved" glyphs at U+E006-U+E013. `hasGlyph` is now false
  for those code points and they draw the U+FFFD fallback glyph instead of nothing; `codePoints` and `glyphCount` each
  shrink by 14, so the `system-font-glyphs` demo no longer shows empty cells. No game could have drawn anything with
  them. The atlas shrinks from 96×154 to 96×140 and every glyph after U+E005 moves up 14 cells, so `getSpriteSheet()`
  and `getGlyph()` report new source rectangles for those glyphs; the glyph shapes are unchanged.
- Behavior change: `SpriteSheet.size` is now a frozen copy. `new SpriteSheet(null, v)` no longer keeps your vector, so
  changing `v` afterward no longer changes the sheet's width and height, and writing to `sheet.size.x` or `.y` throws in
  strict mode. Read the size, and build a new sheet if you need different dimensions.
- Behavior change: `Rect2i` centers round down instead of toward zero. `centerX`, `centerY`, `center`, and `centerTo`
  gave `-3` for a rectangle at `x = -5` with `width = 3` where the true middle pixel is `-4`, so a center did not move
  with its rectangle across zero; they now round down. Results are unchanged for non-negative rectangles, and differ
  only for odd sizes at negative coordinates. `intersectionDepth` and `intersectionDepthTo` now compare doubled centers
  (`2x + w`) without rounding, which fixes a wrong depth for overlapping rectangles left of zero. `applyEasing` (and so
  `interpolate`) now returns exactly `0` and `1` at `t = 0` and `t = 1` for every curve; `back-in`, `back-out`, and the
  bounce curves used to miss by about 1e-16.
- Behavior change: seeded coordinate hashes and noise give a new world for every non-zero seed. `hash1i` / `hash2i` /
  `hash3i` used to fold the seed in as an XOR on `x`, so changing the seed only shifted the same world sideways -
  `new ValueNoise(1)` was seed `0` with neighboring columns swapped, and a game seeding by level number got nearly the
  same terrain on every level. The seed is now scattered and mixed in after the coordinates, so each seed gives an
  unrelated field. One seed, `2126943072`, is the exception: it still gives seed `0` shifted 2^31 columns, which this
  kind of mixing cannot avoid for every seed. Seed `0` (and an omitted seed) is unchanged, bit for bit. Every other seed
  now returns different values from `hash1i` / `hash2i` / `hash3i`, `hash1` / `hash2` / `hash3`, `ValueNoise`,
  `PerlinNoise`, and `SimplexNoise` than it did in 1.5.0-1.8.0: a saved non-zero seed rebuilds a different world, and
  golden tests on seeded hash or noise output need re-recording. No signatures changed. See
  [Coordinate hashing](api-random.md#coordinate-hashing).
- Behavior change, plain JavaScript games only: `null` for a non-size setting in `configure()` now means the same as
  leaving it out. It used to depend on the setting - `targetFPS: null` became `60`, `isSplashEnabled: null` stayed
  `null`, and `keyboardLayout: null` logged a warning. Now the setting takes its default, or stays unset where it has
  none (`isSplashEnabled` then follows the URL flags and dev mode). `null` for `displaySize`, `drawingBufferSize`, or
  `maxCanvasSize` still fails with the same clear size error. TypeScript already rejects these `null`s.
- Behavior change for custom pixel-tier effects: `FullscreenPixelEffect` runs on the `r8uint` pixel chain only, which is
  the only chain the engine ever builds. Its unused RGBA path is gone: `init` throws for any other format, the protected
  `sampler` field is removed, and `fragmentShaderRgba` is no longer read, so a subclass can drop it. `PixelGlitch` and
  `PixelMosaic` are unchanged on screen. See
  [Writing a custom effect](guide-post-process-effects.md#writing-a-custom-effect).
- `@blit386/kit` and `create-blit386` ship in lockstep as 1.9.0 with no engine API change of their own. The scaffolder's
  automatic install now works on Windows (npm, pnpm, and yarn are started through a shell there) and quotes a folder
  name with spaces in the printed `cd` line; `blit agents sync` keeps one managed region even when your notes mention
  its markers, instead of adding another copy on every sync; the agent shell guard also blocks the `git checkout` and
  `git switch` forms that discard uncommitted work, and a `git reset --hard` written with earlier arguments
  (`git reset -q --hard`, `git reset HEAD --hard`) or shortened (`--har`, `--h`); the Zed paste-in snippet in
  `AGENTS.md` now denies the same forms (abbreviated `--force` / `--discard-changes`, `--ours`, `--theirs`, `-p`, git
  options such as `-C dir` before the command) plus `git push -f`, a `+` refspec, `git branch -D` or `-d` with `-f` in
  any spelling, and `git stash drop` / `clear`; and the starter templates no longer ship a dev-only `window.__game` (use
  `BT.testState()`; `blit play` still falls back to it for older games).
- Behavior change: `BT.init()` now resolves `false`, with a console error naming the field, when the overlay is enabled
  and `overlayTimingChartHeight`, `overlayAudioMeterHeight` or `overlayPaletteColumns` is not a whole number of at least
  `1` (a fractional `22.5`, or `0`), or when a field of `overlayStyle`, `overlayTimingChartStyle` or
  `overlayAudioMeterStyle` is not a whole-number palette index from `0` to `255`. These values used to be accepted, so a
  fractional height drew the overlay bands at fractional positions. See [Valid values](api-overlay.md#valid-values).
- Behavior change: a `BT.init()` restart starts with no palette and no palette effects. `BT.palette` throws until the
  new `init()` calls `BT.paletteSet()`, as on a first boot. The previous run's palette, its cycles and fades, and a
  `BT.cameraReset()` still waiting for its tick used to carry into the new game. See
  [Engine readiness](api-core.md#engine-readiness).
- Behavior change: `BT.paletteCycle`, `BT.paletteFadeRange`, and `BT.paletteSwap` throw at the call when a range or
  index touches slot 0 or an `end` reaches past the palette. Slot 0 holds the frozen transparent color, so these used to
  throw a `TypeError` on the next fixed update and stop the game loop, and `BT.paletteSwap(n, 0)` wiped slot `n` before
  throwing. `BT.paletteCycle` now also needs a palette set first, like the fade effects. See
  [Palette effects](api-palette.md#palette-effects).
- Faster: mapping a sprite sheet to palette indices (`SpriteSheet.loadIndexed`, `indexize`, `BT.spritesRefresh`) looks
  colors up in a map instead of scanning the palette per pixel, about 19 times faster for a 256×256 sheet with a
  256-color palette. The result is unchanged: the lowest matching slot still wins. The overlay also stops building new
  strings every frame for a hovered swatch or divider, the audio meter, and the renderer diagnostics row.
- Behavior change: `@blit386/kit`'s `blit play` rejects a `wait`, `hold`, or `drag` time outside 0-60000 ms before a
  browser opens. A `wait:1000000` used to hold a headless browser open for about 17 minutes.

### Fixed

- Dev hot reload: an asset under a folder whose name starts with two dots, such as `public/..assets/`, now hot reloads.
  The plugin used to treat any path starting with `..` as outside the project.
- Dev hot reload: the `blit386/vite` plugin now finds the entry module when it is written `bootstrap (Game)` with a
  space, and no longer treats a module that only mentions `bootstrap(` or the `blit386` import in a comment as the
  entry. Before, such a module became self-accepting and edits to it stopped reaching its importers, while a spaced
  entry got no hot reload and no `BT.isDevMode`.
- The overlay's Present FPS no longer dips for about 30 frames after a tab returns from the background. A gap of a
  second or more between frames is now skipped, the same threshold the game loop uses for tab-switch pauses.
- The overlay palette band now keeps scrolling under a finger drag while a second finger rests in the band. The two
  touches used to take the drag from each other every frame, so the band did not move.
- Dev hot reload: saving an image that no sprite sheet and no `AssetLoader` call uses no longer fetches and caches it.
  An image only `AssetLoader.loadImage` loaded is refreshed in the cache, and the console says so instead of reporting
  that nothing was replaced.
- A sprite drawn from a source rect that lies fully outside its sheet no longer marks wrong colors as used in the
  overlay's palette band, and no longer stalls the frame scanning millions of pixels when the rect is far away. The draw
  itself is unchanged.
- `@blit386/kit`: the Gemini CLI shell and file guards in generated games now run on Windows and from a project folder
  whose path has a space in it - they could not find their own script there, so Gemini let every call through. A missing
  or broken guard script now blocks the call too, instead of letting it through. On Windows a missing `node` still lets
  the call through. Run `npx blit agents sync` in an existing game to pick up the fix.
- `@blit386/kit`: Gemini CLI now formats the file it just edited, and runs the session-start dependency install and
  `blit doctor`, in a generated game whose folder path has a space in it, and the formatter also runs on Windows. Both
  hooks named their script through an already-quoted project path, so they never found it. Run `npx blit agents sync` in
  an existing game to pick up the fix.
- `@blit386/kit`: the shell guard in generated games now also catches a git alias or push setting that outlasts one
  command. Writing an alias with `git config` (any scope, `set`, `--add`, `--file`, or a section rename) or through a
  `GIT_CONFIG_KEY_<n>` / `GIT_CONFIG_PARAMETERS` variable is blocked, like the inline `git -c alias...` already was,
  because a later harmless-looking `git wipe` could run `reset --hard`. Every alias write is blocked, harmless ones
  included; set your own by hand. Writing `remote.<name>.push` or `.mirror` the same ways now asks first. Reading an
  alias (`git config --get alias.x`) still works. To pick up the fix in an existing game, update `@blit386/kit` to this
  release first, then run `npx blit agents sync`: sync copies the guard from the kit you have installed.
- `@blit386/kit`: a `blit agents sync` that finds nothing to update no longer leaves a diff in `.blit/manifest.json`. It
  wrote the manifest's keys in a different order from the scaffolder, so the first sync in every new game left a diff
  that only moved `createdAt` and `vars` below `files`.
- Types that public signatures already used can now be imported by name: `AudioClipLoadOptions`, `AudioClipLoadPhase`,
  `AudioClipProgress`, `AudioClipProgressCallback`, `DemoConstructor`, `ErrorContent`, `Glyph`, `OutputUpscaleFilter`,
  `PaletteJSON` (what `Palette.toJSON()` returns), `SpriteSheetStatus`, and `SpriteUV` (the `out` argument of
  `SpriteSheet.getUVsTo`). A build check now fails when a public signature uses a type the package does not export.
- One bad draw call no longer blanks the game. A `BT.drawRect(rect, -1)` in `render()` used to empty the canvas
  container (canvas included) and rebuild the error panel and its `console.error` line every frame. Now each distinct
  message is reported once and the game keeps running: dev builds show the panel above the canvas, release builds only
  log it. Draw errors also go to the `containerID` passed to `bootstrap()` instead of always `canvas-container`, and
  `displayError` keeps the container's other children. A successful hot reload clears the panel, and the error shows
  again if the fix did not take. See [Bootstrap](api-core.md#bootstrap).
- WebGPU draws keep the order `render()` called them in. It used to draw every primitive (rects, lines, pixels) before
  every sprite (sprites, `BT.systemPrint`, `BT.printFont`) in a frame, so a `BT.drawRectFill` HUD bar drawn over a
  sprite background disappeared under it on WebGPU while the software backend showed it on top. See
  [Draw order](api-rendering.md#draw-order).
- A 1-pixel-tall `BT.drawRect` on the software backend draws only its own row. Its side lines used to run backwards and
  paint one pixel above and below each end, which WebGPU never did.
- A rect or sprite source with a zero or negative width or height draws nothing on WebGPU, as it already did on the
  software backend. WebGPU used to fill a negative-width rect backwards, draw a width-0 outline as two columns, and draw
  a negative-width sprite source mirrored. See [Empty and negative sizes](api-rendering.md#empty-and-negative-sizes).
- A partially transparent palette slot shows the page behind the canvas the same way on both backends. The software
  backend used to draw every slot fully opaque except the clear color, and WebGPU handed the canvas straight color where
  it expects premultiplied, so a 50% slot looked brighter than intended. See
  [Partially transparent palette slots](api-rendering.md#partially-transparent-palette-slots).
- A `BT.drawSprite` source rect that runs past the sheet edge draws only the part inside the sheet on WebGPU, as on the
  software backend. The sprite shader used to read texels outside the texture, whose value depends on the GPU driver.
- A `BT.captureFrame()` still pending when `BT.init` restarts the engine rejects with "renderer was reset" instead of
  never settling. The old renderer was dropped without rejecting its pending captures.
- `BT.inputString` receives typed text. It was built from the `beforeinput` event, which browsers only send to editable
  elements, never to a canvas, so it only ever saw Tab and Escape and a name-entry screen stayed empty. It now reads
  each `keydown`: printable ASCII and Backspace (`\x08`), repeating while held, and Enter (`\x0d`) once per press; Ctrl
  and Alt shortcuts type nothing. Text typed just before the canvas loses focus, such as the Tab that moves focus away,
  still arrives. IME composition, touch-screen keyboards and paste are not supported. See
  [Text input buffer](guide-input.md#text-input-buffer).
- A key held when the canvas or the window loses focus now reports a release. Blur used to drop held keys without an
  edge, so `BT.isKeyReleased`, `BT.isReleased` and `BT.isAnyKeyReleased` never fired and a release-to-fire or
  charge-and-release game stayed stuck after an alt-tab mid-hold. The release reaches the next `update()`, the same way
  a gamepad disconnect already did. See [Keyboard](guide-input.md#keyboard).
- Pointer input: a page-mode wheel (`deltaMode` 2) over a canvas inside an iframe scales by that iframe's height, not
  the top window's, and a touch whose pointer the browser already ended no longer throws from the `pointerdown` handler.
- A `bootstrap()` `onSuccess` callback that throws no longer tears down a game that already started. The error used to
  reach bootstrap's own error handler, which replaced the canvas with an "Unexpected Error" panel, called `onError`, and
  resolved `false` while the game loop kept running and `BT.isReady` was `true`. It is now logged to the console, and
  `bootstrap()` resolves `true`. See [Core](api-core.md).
- `Random.int()` and `Random.intInclusive()` explain a bound outside the 32-bit integer range instead of wrapping it:
  `random.int(2 ** 31)` used to fail with a confusing `maxExclusive > min` message about a negative bound.
  `Random.weighted()` throws for a weight that is not a finite number; an `Infinity` weight used to make it return the
  last item every time. A `NaN` weight used to count as 0 and now throws as well, so a weight computed as
  `score / total` needs a guard when `total` can be 0. See [Random](api-random.md).
- `Color32.toUint32()` returns an unsigned 32-bit value, as documented. Every color with alpha 128 or more came back
  negative (`Color32.red.toUint32()` was `-16776961`, not `0xff0000ff`), so comparing it to a hex literal or using it as
  a map key next to `>>> 0` values failed. `Color32.fromUint32` accepted both forms and is unchanged.
- `Vector2i.normalized()` on a zero vector, `BT.outputSize` before init, and `BT.systemPrintMeasure()` before init
  return a new `(0, 0)` vector. They used to hand out the frozen `Vector2i.zero()`, so
  `velocity.normalized().mulInPlace(speed)` threw `TypeError` only when the entity stood still. See
  [Core types](api-core-types.md).
- `BT.musicPlay` with a non-finite `overlap` (`NaN` or `Infinity`) now throws before anything changes. It used to fade
  out the current track first and then throw, leaving silence. `BT.soundPlay` now rejects a non-finite `priority` the
  same way it already rejected a bad `volume`, `pitch` or `pan` (once audio has unlocked - a locked call is still
  dropped before its options are checked); a `NaN` priority used to steal any voice, even one played at a higher
  priority.
- Behavior change: `BT.audioVolumeGet` called before `BT.init()` now returns `1`, the volume every bus starts at,
  instead of `0`.
- A second key mapped to an already-held face button no longer fires another press, and releasing one of two held mapped
  keys no longer fires a release. With the `'single'` layout, holding `KeyW` and then pressing `ArrowUp` used to report
  `BT.isPressed(BT.BTN_UP)` twice (and `'versus'` did the same for Space then `KeyB`); the button now counts as pressed
  once when it goes from no mapped keys held to one, and released once when the last mapped key comes up. A keyboard tap
  between two updates still counts as one press and one release. See [Input](guide-input.md).
- The system font's en dash and em dash have their proper widths. The em dash was a copy of the hyphen and the en dash
  was narrower than both, so text with an em dash (U+2014) drew the same pixels as a hyphen. The en dash is now 5 px
  wide, like the hyphen, and the em dash fills the whole 6-px cell, so a run of em dashes joins into one line.
- `BT.musicPlay` before the first click now throws on an invalid loop region, like it does after. A `loopStart` without
  a `loopEnd`, or a pair outside the clip, set in `init()` used to be stored and then only logged when audio unlocked,
  so no music played and nothing threw. See [Audio](api-audio.md).
- An image hot replace no longer strands the other sprite sheets when one fails. When several sheets were loaded from
  the same image and the new image broke one of them (for example a color that is not in the active palette), the sheets
  after it stayed in `loading` forever and kept the old pixels. Each sheet is now replaced on its own: the failing sheet
  is marked `failed` and logged with the image URL, and the rest still get the new image. See
  [Hot reload](guide-hot-reload.md).
- A sprite sheet whose image hot replace fails no longer ends up half replaced. When the new image had a color missing
  from the active palette, the sheet took the new size and image but kept the old palette indices and texture. It now
  keeps its old image, size and pixels, is marked `failed`, and the next good save replaces it. See
  [Hot reload](guide-hot-reload.md#asset-hot-replace-matrix).
- A `.btfont` hot reload whose glyphs do not fit the new texture no longer breaks the font. It used to swap the texture
  first and then throw, so the old glyph rectangles pointed into the new image. The glyphs are now checked against the
  new texture before anything changes, and a bad file leaves the font as it was.
- `AudioClip.clear()` now also stops loads already in flight from re-caching their clip when they finish. Such a load
  also used to remove a newer load of the same URL from the in-flight list, so a second request started a duplicate
  download and `BT.loadingAssetsCount` read too low.
- A sound hot reload no longer brings back a clip that `unload()` released while the new file was downloading, and two
  reloads of one clip started by hand no longer leave the music player on the first new buffer. The clip's buffer is now
  read after the download, not before it.
- `BT.paletteCycle` with a very large `speed` no longer freezes the game. A speed of `1e9` used to rotate the range
  about 17 million times in one tick. Whole turns of the range are now skipped, so a tick does at most one turn of work
  and lands on the same colors. A tick that lands exactly on whole turns no longer marks the palette dirty.
- Behavior change: `BitmapFont.load` now rejects a `.btfont` whose `texture` leads to another site than the font file,
  with an `AssetLimitError`. A font loaded by a bare file name (`font.btfont`) could point its texture at any absolute
  URL, which loaded a cross-origin image and later tainted the canvas. Relative paths and embedded data URIs load as
  before. See [Asset size limits](api-assets.md#asset-size-limits).
- Saving an image while the game is still loading it no longer leaves the old image cached. The reload was cached under
  the watcher's path, and the game's own load then cached the older image under the game's path, so the next
  `AssetLoader.loadImage` returned the old pixels. The reload now takes over the game's cache entry.
- Two saves in quick succession can no longer leave the older version of your game running. A hot reload that changed
  `init()` or the constructor waits for the new `init()` to finish, and a second save landing in that window used to
  start its own swap against the old instance, so whichever `init()` finished last won. Hot swaps now run one at a time:
  each starts after the previous one settles and builds on whatever it installed, and a failed swap does not block the
  next one. See [Hot reload](guide-hot-reload.md).
- `BT.musicPlay` and `BT.musicStop` now reject a non-finite `fadeMs` (and `BT.musicPlay` a non-finite `volume`) before
  changing anything. Before, `BT.musicStop(Infinity)` left the track audible at full volume while `BT.isMusicPlaying`
  was `false`, and `BT.musicStop(NaN)` threw a raw browser error.
- On macOS, pressing Cmd plus a letter (Cmd+A, Cmd+Z) no longer leaves that letter held forever. Browsers send no
  `keyup` for a key pressed while Cmd is held, so the key stayed down and, say, player 0 kept walking left. Keys pressed
  while Cmd (the Meta key) is held are now ignored on every platform; keys already held when Cmd goes down are
  unaffected.
- A hidden file written into an asset folder no longer reloads the running game. Finder's `.DS_Store` and vim's `.swp`
  files used to trigger a full page reload through the `blit386/vite` plugin and lose your game state; files whose names
  start with a dot are now ignored.
- A `NaN` or infinite `BT.soundPlay` option no longer breaks the voice pool. A bad `volume`, `fadeInMs`, or `atTime` (or
  a negative `atTime`) used to throw after the voice slot was taken, leaving a voice that never started and never ended;
  the next time that slot was reused, `BT.init` restarted, or a clip was unloaded, `stop()` on it threw. `BT.soundPlay`
  now rejects a non-finite `volume`, `pitch`, `pan`, `fadeInMs`, or `atTime`, and a negative `atTime`, before it takes a
  slot, and `BT.soundPitchSet`, `BT.soundPanSet`, and the `fadeOutMs` of `BT.soundStop` give the same clear error
  instead of a raw browser one (`BT.soundStop` now checks the fade even for a voice that has already ended, and
  `BT.soundPlay` checks its options even before audio is attached). See [Volume](api-audio.md#volume).
- `Palette.nes()` no longer renders NES colors `$38`-`$3D` as black. The preset data stopped one row short, so slots
  56-63 kept the default black; they now hold the last row of the table (pale yellow through pale pink, then two blacks,
  as on hardware).
- Asset hot reload no longer stops after the first code hot reload. Saving a PNG, sound, or font under `public/` swapped
  it in place only until you edited game code; from then on nothing happened until a full page reload. The engine now
  listens for asset changes again each time Vite re-runs the entry module.
- Asset hot reload in the `blit386/vite` plugin no longer silently does nothing when Vite's `base` is not `/`, when
  `assetDirs` names a subfolder of `public`, or when it names a folder outside `public`. The plugin built the URL from
  the `assetDirs` entry alone, so the engine never found the asset it had loaded; it now builds the URL the way Vite
  serves the file (`base` plus the path under `publicDir`, or under the project root outside it). `assetDirs` only
  chooses which files are watched.
- Saving an asset whose name contains `@`, `+`, `,`, `;`, `=`, `&`, `$` or `:` (`hero@2x.png`) now hot reloads it. The
  plugin percent-encoded those characters while the engine keys the asset by the browser's own URL form, so the save
  replaced nothing and logged nothing. The plugin now builds the URL the way the browser does.
- Asset hot reload now finds a sound or image the game loaded by a relative path (`AudioClip.load('sfx/boom.wav')`). The
  plugin always sends a rooted path, so a relative-path sound was never replaced, and a relative-path image was cached a
  second time under the rooted path, so a later `SpriteSheet.load('sprites/hero.png')` got the old image back. A save
  that matches nothing loaded now logs one console line instead of passing silently.
- The `blit386/vite` plugin now rejects option values it would misread, with an error naming the option. An unknown
  asset kind (`'images'`) was broadcast and dropped by the page, `assetTypes` keys like `png` or `.PNG` never matched,
  `fullReloadOnUnknownAssets: 'false'` counted as true, and a string `assetDirs` failed with `.map is not a function`.
- Two quick saves of one asset no longer leave the older version on screen. Their reloads ran side by side, and when the
  older one finished decoding last it replaced the newer image. Reloads of one file now run one after another.
- The `blit386/vite` plugin now watches Vite's own `publicDir` by default. Before, the default `assetDirs` was a fixed
  `public`, so a game with `publicDir: 'static'` got no asset hot reload and no message. With `publicDir: false` nothing
  is watched by default. An explicit `assetDirs` behaves as before.
- `AudioClip.synth()` no longer renders pure silence for a short clip with the default envelope. A clip of 0.1 seconds
  or less (the default `attack` plus `release` is 0.11) used to start its release at the first sample, from a gain of 0,
  so nothing played, and slightly longer clips peaked below full volume. When `attack + release` is longer than the
  clip, both are now scaled down by the same factor, so the attack reaches full gain and the last sample is still
  exactly 0. Clips long enough to fit both, and every `BT.synthPreset`, are unchanged bit for bit. See
  [Synth](api-audio.md#synth).
- `AudioClip.synth()` now throws for a `NaN` or `Infinity` in any numeric field, and for a negative `volume`, instead of
  rendering a broken sound. Before, `volume: NaN` gave a clip of pure `NaN`, `dutyCycle: NaN` or `vibrato.depth: NaN`
  gave a flat signal with no tone, `envelope.attack: NaN` skipped the attack, and `frequency: Infinity` turned the phase
  into `NaN`. `volume` stays unbounded above, since the output is clamped. See [Synth](api-audio.md#synth).
- `AudioClip.synth()` now throws an engine error for a `duration` shorter than half a sample at the audio context's
  sample rate (for example `0.00001` at 48000 Hz). Before, it passed validation and the browser threw a bare
  `NotSupportedError` from `createBuffer`. See [Synth](api-audio.md#synth).
- `BT.musicStop()` called before the player's first click now cancels a `BT.musicPlay()` remembered while audio was
  locked. Before, the stopped track still started on the first click.
- A throw in a game's `update()` or `render()` no longer freezes the game for good. The loop used to stop scheduling
  frames while still counting itself as running, so even a hot-reload save that fixed the typo left the game frozen
  until a page reload. Now the error reaches the console once, the loop stops, and the next successful hot-reload save
  starts it again: a method-only swap keeps every field, and a re-init keeps whatever `onHotReload` restores. It does
  not restart while a `BT.renderAt` seek holds the loop. See
  [After a runtime error](guide-hot-reload.md#after-a-runtime-error).
- A pointer click or tap whose down and up both land between two `update()` steps is no longer lost. `BT.isPressed` and
  `BT.isReleased` for `BT.BTN_POINTER_*` used to compare the button against its previous state only, so a Playwright
  `page.mouse.click()` (zero delay), a fast trackpad tap, or a quick touch showed neither edge and the game never saw
  the click. Each press and release is now remembered until the next rollover and reaches exactly one `update()` (and,
  for the overlay, one rendered frame). Gamepads are unchanged: they are polled, so a press shorter than a poll cannot
  be seen. See [Frame-timing semantics](guide-input.md#frame-timing-semantics).
- Changing `isWakeLockEnabled`, `preferredOrientation`, `isCapturingPointerScroll`, `isCapturingKeyboardScroll`,
  `isDetectingDroppedFrames`, or `isFrameCaptureShortcutEnabled` in `configure()` now forces a full page reload during
  hot reload. The engine reads these once at boot, so a method-only or re-init swap silently left the old value in
  place. See [Hot reload](guide-hot-reload.md#tier-3-hardware-settings-change).
- Gamepad presses and releases now reach exactly one `update()`. Gamepad edges rolled over once per rendered frame, so
  on a display faster than `targetFPS` (every 120 Hz ProMotion screen at the default 60) about half of them were never
  seen by `update()`, a frame that ran several updates after a hitch reported one press to each of them, and
  hold-to-repeat never started after a missed press. They now clear once per fixed update, like keyboard edges, so
  `BT.isPressed`, `BT.isReleased`, `BT.isAnyButtonPressed`, and `BT.isAnyButtonReleased` read from `update()` see each
  edge once. Code that read gamepad edges from `render()` to work around this should move them back to `update()`:
  `render()` no longer sees an edge an update already consumed. A parked `BT.captureFrame()` no longer consumes gamepad
  edges either. See [Frame-timing semantics](guide-input.md#frame-timing-semantics).
- Pointer movement, releases, and wheel scroll now reach `update()` in full, and a click counts once. Pointer state
  rolled over once per rendered frame, so on a display faster than `targetFPS` `update()` lost about half of
  `BT.pointerDelta()` (a drag or a flick ran at half speed on a 120 Hz screen), about half of
  `BT.isReleased(BT.BTN_POINTER_*)` edges (drops and charge-on-release broke), and about half of
  `BT.pointerScrollDelta`; a frame that ran several updates reported one click to each of them. Read from `update()`,
  these now cover everything since the previous `update()` and report each edge to exactly one update. Read from
  `render()` they still cover the current rendered frame, so render-side readouts do not change. A parked
  `BT.captureFrame()` no longer consumes pointer edges. See
  [Frame-timing semantics](guide-input.md#frame-timing-semantics).
- The splash no longer cancels browser shortcuts while it waits on `init()`. Ctrl, Cmd, or Alt chords and F1-F12
  (reload, find, fullscreen, DevTools) used to be swallowed for as long as the splash held, and still skip it now. See
  [The skip](guide-splash.md#the-skip).
- `AudioClip.synth` now throws when `seed` is missing or not a finite number. A plain-JavaScript call that left `seed`
  out used to get noise from a time-based seed that changed on every run.
- Image size limits now check the decoded size. A large PNG shown at a small size through an `<img width="64">` used to
  pass the limit and then decode in full, and a 128 px image shown at 64 px uploaded only its top-left 64x64. Sprite
  sheets and the asset loader now read `naturalWidth` and `naturalHeight`. See
  [Asset size limits](api-assets.md#asset-size-limits).
- `.btfont` files are now size-checked while they download. An oversize `Content-Length` is refused without reading the
  body, and a body without one stops at 1 MiB. It used to read the whole file before checking, on both load and hot
  reload.
- `AssetLoader.clear()` now also stops images that are still loading from putting themselves back in the cache.
- `AudioClip` `onProgress` reports `ratio: null` for a content-encoded (for example gzip) response instead of a value
  above 1. See [API: Audio](api-audio.md#loading).
- After a hot reload that only edits methods, `onOrientationChange` and `onReducedMotionChange` now run the edited code,
  and a handler added during the session fires. They used to keep calling the version from when the game started. See
  [Hot reload](guide-hot-reload.md#tier-1-method-only-change).
- `BT.drawLine` on a diagonal that is huge or mostly off-screen no longer walks every pixel. The software backend used
  to step all 2,000,000 pixels of a line like `(0, 0)` to `(2000000, 1)` and froze the frame; both backends now clip
  diagonals to the viewport first, so only the visible pixels cost anything. The visible pixels are identical to an
  un-clipped line. See [Primitives](api-rendering.md#primitives).
- A second `BT.init()` after the first one resolved now restarts cleanly. It used to start a new game loop without
  stopping the old one, so the game ran at double speed, and it leaked the previous `GPUDevice`. The old loop now stops,
  the old device is destroyed, and sprite sheets and fonts kept across the restart keep working. The BLIT386 splash
  plays once per page load, not again on the restart (unless a splash frame threw, which plays it again instead of
  leaving it stuck mid-fade). An `init()` made while another is still running is still rejected. See
  [Initialization](api-core.md#initialization).
- `BT.drawPixel` with a fractional coordinate now truncates toward zero, like `Vector2i`. On the software backend it
  used to write the color at a shifted byte offset and corrupt the neighboring pixels.
- A keyboard key no longer stays held when focus leaves the canvas mid-press (it used to swallow the next press), and a
  mouse button released outside the page is now let go on the next move.
- A single gamepad that Chrome or Vivaldi reports at index 1 is now player 0. A newly connected pad takes the lowest
  free player and keeps it until it disconnects, so unplugging one pad no longer moves the others. See
  [Gamepad API](guide-input.md#gamepad-api).
- Unmuting a bus now restores the volume set while it was muted, instead of the volume from before the mute. A volume or
  `fadeMs` of `NaN` or `Infinity` is now rejected with a plain error instead of failing inside Web Audio. See
  [Mute](api-audio.md#mute).
- `BT.paletteSet` no longer tells you to call `BT.spritesRefresh()` after a value swap, where refreshing would fail
  because the original colors are gone.
- The WebGPU and software backends now draw the same pixels in three cases. A sprite or glyph pixel whose palette color
  has alpha `0` is transparent on both (software drew it opaque). A pixel whose index plus `paletteOffset` lands past
  the palette is skipped on both (software drew black, and WebGPU showed a stale color from a larger palette set
  earlier). And bitmap text on WebGPU now treats a character outside the Basic Multilingual Plane, such as an emoji, as
  one character, so it matches `measureText` and centered or right-aligned text lines up. See
  [Create and activate a palette](guide-palette.md#create-and-activate-a-palette).
- `BT.spritesRefresh()` now re-maps every indexized sprite sheet, not only sheets drawn at least once, so a sheet loaded
  in `init()` but first drawn in a later level no longer shows wrong colors after a layout swap. The engine also stops
  holding on to every sheet it has drawn: `sheet.destroy()` removes a sheet from the refresh list, and a sheet the game
  simply drops can be garbage-collected (during a hot-reload dev session it stays loaded until `destroy()`). A sheet
  whose colors are missing from the new palette keeps its old indices and is retried by the next refresh, instead of
  being dropped for good.
- With `overlayPaletteRowsVisible` set, the padding below the last visible swatch row in the overlay palette band no
  longer shows a tooltip for a row that is not drawn, and a click there no longer copies that hidden index.
- The overlay's `Copied N` / `Copy failed` swatch tooltip clears after its usual 0.75 s when `BT.ticksReset()` or a
  `BT.renderAt` replay restarts the tick counter while it shows. It used to stay up for as many ticks as had passed
  before the reset.
- The overlay timing chart picks its tag label colors with the same palette offset rule as the rest of the overlay text,
  so a tag at index 0 draws with offset 0 instead of `-1`.
- The JSDoc of the eight `BT` aliases deprecated on 2026-05-31 now says `Deprecated since 1.1.1`, the release that
  deprecated them. It used to name `0.1.0` or `1.0.3`. See [Deprecation Timeline](reference-deprecations.md).
- The overlay's Present FPS no longer dips each time the overlay body is shown again. It was sampled only while the body
  was visible, so the first frame after 10 s hidden read about 53 instead of 60 and took about 30 frames to recover.
- A lost WebGPU device (a GPU process crash, a driver reset, a laptop switching graphics cards) now logs one clear
  console error that says to reload the page. The game used to freeze on a black canvas with no message while the loop
  kept running. See [Browser Support](api-browser-support.md).
- A WebGPU start that fails after it got a device (a texture limit too small for the canvas, an unusable canvas context,
  or a failed `configure`) now destroys that `GPUDevice` before falling back, instead of leaking it.
- Pressing F9 while `BT.renderAt` holds the loop stopped now copies the seeked frame to the clipboard. The copy used to
  wait for a frame that never came until `BT.resume()`, and every later F9 press was ignored meanwhile. Shift+F9 still
  waits for `BT.resume()`. See [Core](api-core.md#seeking-a-frame-with-renderat).
- The software renderer now logs a clear console error when it cannot start because WebGPU already uses the canvas (a
  `BT.init()` restart with `backend: 'software'`, or a fallback after WebGPU got as far as the canvas). `BT.init()` used
  to resolve `false` with only "Failed to initialize renderer". See [Browser Support](api-browser-support.md).
- `BT.paletteFlash()` throws at the call when its color is not a `Color32`. A `null` or `undefined` color from plain
  JavaScript used to be accepted and then threw a `TypeError` from inside the engine on the next tick, away from the
  line that caused it. See [Palette](api-palette.md#palette-effects).
- A `BT.renderAt` seek from `'start'` whose replay `init()` fails now puts back the tick count, the `BT.random` stream,
  the camera, and the post-process clock. The old game used to resume on a clock reset to tick 0. Cleared palette and
  post-process effects and pending input edges are still not restored. See
  [Core](api-core.md#seeking-a-frame-with-renderat).
- A frame seeked with `BT.renderAt` now shows the same engine overlay on every run and in every capture. While the seek
  holds the loop, the present FPS reads the target rate, the frame, `update()` and `render()` times read `0.0ms`, the
  counts read 0 and the timing chart is empty. These numbers came from the wall clock, so two captures of the same frame
  differed in a few overlay digits. Live play is unchanged. See [Core](api-core.md#seeking-a-frame-with-renderat).
- The splash keeps its fade-out when `init()` takes a while. After a load of more than about 1.3 s the lit logo cut
  straight to black, and a late frame could end the fade before it reached black. See
  [It doubles as a loading screen](guide-splash.md#it-doubles-as-a-loading-screen).
- Audio downloads time out after 15 s of silence instead of 15 s in total, so a long music track on a slow connection no
  longer fails while its bytes are still arriving. See [API: Audio](api-audio.md#loading).
- The first `update()` after the game loop starts measures its frame time from the same clock as every later frame. It
  used to start from `performance.now()`, which runs ahead of the `requestAnimationFrame` timestamp, so the first delta
  came out too short.
- When a frame draws more primitives than the buffer holds, whole rectangles and pixels are dropped instead of half
  rectangles, the console warns once per frame instead of once per vertex, and a long line stops at the first dropped
  pixel instead of logging about two million warnings for one off-screen diagonal. See
  [Primitives](api-rendering.md#primitives).
- `@blit386/kit`: the agent shell guard in generated games no longer misses a destructive git command written inside a
  subshell or `$(...)`, across a line continuation, as `GIT` or `git.exe`, after a quoted `-C "my dir"`, or behind an
  inline `-c alias` in any case, and a safe `git restore --staged` or `git clean -n` no longer excuses a destructive one
  later on the same line. It also refuses `git checkout-index -f` and `git read-tree --reset`. Behavior change:
  `git push` with `--delete`, `-d`, a `:branch` refspec or `--mirror`, and any push refspec or mirror mode set inline
  with `-c` or `--config-env`, now ask you first (Codex and Gemini CLI refuse them) where they used to run. The Claude
  Code and Gemini CLI hooks also block, instead of allowing, when the guard cannot load, and Claude Code's when `node`
  is missing. The guard now also asks first for a force push bundled with other flags (`git push -uf`), an abbreviated
  `--force-with-lease` (`--force-w`), and a forced branch delete in any spelling (`-df`, `-d -f`, `--delete --force`).
- `@blit386/kit`: the OpenCode guard plugin in generated games blocks the call when the guard cannot load, instead of
  OpenCode dropping the plugin and running everything. It also blocks a git command the guard wants you to confirm when
  OpenCode's own permission list would not prompt for it as written (an uppercase `GIT`, `git -C "my dir" push -f`, a
  tab-separated or `bash -c` form); the plain form still reaches OpenCode's prompt. Run `npx blit agents sync` in an
  existing game to pick up the fix.
- `@blit386/kit`: `blit migrate --write` no longer breaks a `vite.config` whose last import spans several lines - it
  used to insert the `blit386/vite` import inside that statement. It also ignores imports, `defineConfig` calls, and
  `plugins` keys inside comments and strings, and adds `blit386()` only to the top-level `plugins` list, not a nested
  one such as `build.rollupOptions.plugins`. Behavior change: a config it cannot edit safely (a quoted or shorthand
  `plugins` key, a spread in the config object, an import attribute) is now reported as one to change by hand instead of
  being rewritten. It no longer writes through a symlinked source file or `vite.config` that points outside the project.
  `blit agents sync`, `add`, and `doctor` report a damaged `vars` block, or a `.blit/manifest.json` that is `null` or an
  array, instead of crashing. `blit doctor`, `blit upgrade`, and `blit migrate --write` treat a git repository with no
  commit yet as unsaved work, the same as no repository. `blit agents sync --force <path>` accepts `./CLAUDE.md` and
  absolute paths inside the game, refuses a path outside it, and warns and exits 1 for a path that matches no kit file
  or names a file you own. `blit agents add zed` merges into a `.zed/settings.json` that has comments or trailing
  commas, keeping the comments, and says which keys to copy by hand when it cannot. `blit doctor` prints install and
  update hints for the package manager the game uses, and the commands the CLI tells you to run start with `npx blit`,
  so they work from the game folder.
- `@blit386/kit`: the code snippets in the kit docs run when pasted into a game - several lacked their `import` line or
  used a field they never set - and the agent skills name the game's own package manager instead of always `npm run`.
  Run `npx blit agents sync` in an existing game to pick up the fix.
- `create-blit386`: the starter game's paddle now follows a finger on a phone or tablet - it read only pointer slot 0,
  which the engine keeps for the mouse - and a mouse resting over the game no longer switches the arrow keys off. The
  scaffolder installs before it makes the first commit, so the commit holds the lockfile that the optional CI workflow
  needs, and starts git on a `main` branch, the one that workflow runs on. When git cannot commit (no name or email
  set), it says how to fix that instead of saying nothing. The optional CI workflow and the GitHub Copilot setup
  workflow use current `actions/checkout` and `actions/setup-node` pins. A folder named after one of the game's own
  packages (`vite`, `blit386`) gets a `-game` package name, which npm can install. A game created with Yarn 2 or later
  gets a `.yarnrc.yml` that makes Yarn install a `node_modules` folder, which `npx blit` needs, and its optional CI
  workflow installs with `yarn install --immutable`, which Yarn 2 and later read as a frozen lockfile.

## 1.8.0 - 2026-10-18

### Added

- `BT.isReady`: a public readiness flag that becomes `true` only once `init()` has resolved and the game loop exists, so
  an external driver (screenshot tool, play-testing harness) can wait before seeking or reading state instead of
  matching an error message. See [Engine readiness](api-core.md#engine-readiness).
- Deterministic seek: `BT.renderAt(seconds, { from })` stops the loop and renders exactly the frame at that tick with no
  `requestAnimationFrame`, so it works in hidden and headless pages. `from: 'start'` (default) resets engine-owned state
  and replays into a fresh instance of the game class (`init()` runs on a new object, so counters, clocks, and arrays
  from the replaced run cannot leak in; an object-literal game re-runs `init()` on itself); `from: 'current'` steps
  forward. If the fresh instance's constructor or `init()` fails, the call rejects, palette effects are cleared, and the
  previous instance stays active. `BT.resume()` restarts the loop from the seeked tick, and `BT.captureFrame()` after a
  seek captures the seeked frame. The audio context is suspended while a seek holds the loop stopped, and a gesture that
  unlocks audio mid-seek stays suspended until `BT.resume()`. See
  [Seeking a frame with renderAt](api-core.md#seeking-a-frame-with-renderat).
- Nine-slice panels: `NineSlice.fromSheet(sheet, outer, inner, { edges, center })` and
  `BT.drawNineSlice(nineSlice, destRect, paletteOffset?)` draw one piece of panel art into boxes of any size. Corners
  stay 1:1; edges and center each stretch (with the sprite stretch rule) or tile (1:1, last tile cropped). Boxes smaller
  than the corners crop them, so panels can animate open from size 0. Both backends match pixel for pixel. See
  [Nine-slice panels](api-rendering.md#nine-slice-panels).
- Sprite pivot: `SpriteDrawParams.pivot` places a sprite by any point in source pixels instead of its top-left. The
  point goes through the flags, then the scale, and lands on the `Vector2i` destination, so a character drawn by its
  feet stays put when it flips, turns, or grows. An explicit `(0, 0)` is the source origin and moves under flips, unlike
  no pivot; assign `params.pivot = undefined` to reset a reused object. A `Rect2i` destination with a pivot shows an
  error. See [Flipping, rotating, and scaling sprites](api-rendering.md#flipping-rotating-and-scaling-sprites).
- Sprite scale and stretch: `SpriteDrawParams.scale` takes a positive integer or a `Vector2i` of positive integers and
  multiplies the post-flags footprint in screen axes, and the params form of `BT.drawSprite` accepts a `Rect2i`
  destination that the sprite is stretched into. Both use nearest-neighbor sampling at pixel centers, identical on
  WebGPU and software. A `Rect2i` needs the params form (`BT.drawSprite(sheet, src, rect, {})`); development builds show
  an error when one reaches the fast path. See
  [Flipping, rotating, and scaling sprites](api-rendering.md#flipping-rotating-and-scaling-sprites).
- Sprite flip and quarter turns: `BT.drawSprite(sheet, src, dest, params)` takes a `SpriteDrawParams` object as the 4th
  argument, with `flags` (any combination of `BT.FLIP_H`, `BT.FLIP_V`, `BT.ROT_90_CW`, `BT.ROT_180_CW`, `BT.ROT_270_CW`)
  and `paletteOffset`. The flags compose in a fixed order into 8 orientations, `dest` is the top-left of the turned
  footprint, and both backends match pixel for pixel. The number form of the 4th argument is unchanged and still
  allocation-free. See
  [Flipping, rotating, and scaling sprites](api-rendering.md#flipping-rotating-and-scaling-sprites).
- `BT.drawTile`: draw one cell of a grid-shaped sprite sheet by row-major index (`BT.drawTile(sheet, index, destPos)`)
  or by column and row (`BT.drawTile(sheet, col, row, destPos)`), with an optional `paletteOffset`, using a tile size
  stored on the sheet. `BT.drawTile(sheet, col, row, tileSize, destPos)` passes the size per call instead. Square or
  non-square tiles; a partial edge cell is not a tile, and out-of-grid tiles are an error. Allocation-free. Set the grid
  with the new `tileSize` option of `SpriteSheet.load` / `SpriteSheet.loadIndexed` or the `sheet.tileSize` property;
  `sheet.tileRect(...)` and `Rect2i.fromTile(...)` return the rectangle. See
  [Drawing tiles](api-rendering.md#drawing-tiles).
- `BT.BTN_L2`, `BT.BTN_R2` and `BT.BTN_TRIGGER`: digital trigger buttons for `BT.isDown` / `BT.isPressed` /
  `BT.isReleased`, on at 50% pull or more (fixed threshold). Gamepad only - the keyboard never triggers them and
  `BT.inputMap` ignores them; `BTN_L` / `BTN_R` remain the shoulders, and `BT.isAnyButton*` still covers only `BTN_UP`
  to `BTN_SELECT`. See [Triggers: analog or digital](guide-input.md#triggers-analog-or-digital).
- `BT.isAnyKeyDown()`, `BT.isAnyKeyPressed(repeatRate?)`, `BT.isAnyKeyReleased()`, and the gamepad twins
  `BT.isAnyButtonDown(player?)`, `BT.isAnyButtonPressed(player?, repeatRate?)`, `BT.isAnyButtonReleased(player?)`: ask
  about the whole keyboard or one player's gamepad instead of a named key, for "press any key to start" screens. Pressed
  fires on every new key or button, even with another held. Released follows RetroBlit and means _everything_ is up now,
  so letting go of one key while another stays down does not fire it. `isAnyButton*` covers `BTN_UP` to `BTN_SELECT`
  only (no sticks, triggers, keyboard, or pointers). See
  [Any key and any button](guide-input.md#any-key-and-any-button).
- `BT.nativeScreenToDisplayPos(clientX, clientY)`: converts viewport coordinates, such as a DOM event's `clientX` /
  `clientY`, to display coordinates with the same math pointer input uses (floor, then clamp to `[0, displaySize - 1]`).
  Use it for DOM events the engine does not wrap, such as a file dropped onto the canvas. It returns `null` before
  initialization, for a zero-size canvas, or for a non-finite coordinate. Pointer input now shares the same conversion
  function, so the two cannot drift. See [Input guide](guide-input.md#converting-your-own-dom-events).
- `keyboardLayout` in `configure()`: `'single'` gives player 0 WASD _and_ the arrow keys, so a one-player game reading
  `BT.isDown(BT.BTN_LEFT)` finally answers to the left arrow; player 1 moves to IJKL, and keyboard scroll capture turns
  on unless `isCapturingKeyboardScroll` is set explicitly. The default `'versus'` keeps today's split (WASD for player
  0, arrows for player 1), so existing games are unchanged. `BT.inputMapReset()` restores the active layout's defaults,
  and the new tables are exposed as `BT.DEFAULT_KEYBOARD_SINGLE_PLAYER1` / `BT.DEFAULT_KEYBOARD_SINGLE_PLAYER2`. See
  [Keyboard layouts](guide-input.md#keyboard-layouts).
- `testState()` game hook and `BT.testState()` readout: a game can return plain JSON from an optional `testState()`
  method on its class, and an agent play-testing in dev reads it with `window.BT.testState()` instead of a hand-written
  `window.__game` global. The result is `{ ticks, backend, state }`, with an `error` field when the readout threw. See
  [Test state for agent play-testing](api-core.md#test-state-for-agent-play-testing).

### Changed

- `BT.init`: a call made while another `init()` is still running now resolves to `false` without touching engine state,
  and `BT.isReady` stays `false` for the whole of any `init()`, including a re-init after an earlier success. A second
  `bootstrap()` during init is refused with a logged error instead of racing the first. See
  [Engine readiness](api-core.md#engine-readiness).
- `BT.captureFrame()` called while `BT.renderAt` holds the loop stopped re-renders the seeked frame instead of waiting
  for a loop frame that never comes. See [Frame capture](api-rendering.md#frame-capture).
- Palette effects (`paletteCycle`, fades, flashes) now advance once per fixed update, right after the game's `update()`,
  on the tick clock (`ticks * 1000 / targetFPS`) instead of once per rendered frame on `performance.now()`. They follow
  the fixed-step loop rather than wall time or the display's refresh rate, and `BT.ticksReset()` pauses them for an
  update instead of running them backwards. A palette write made in `render()` now lands after the effects rather than
  before them. An effect's time counts from when it was added, so the first update after an idle gap sees only the time
  since `add`, including at tick 0. See [Palette effects](api-palette.md#palette-effects).
- The `deltaMs` passed to post-process effects is tick-clock time since the previous rendered frame, not
  `performance.now()`. No built-in effect reads it.
- `@blit386/kit` and `create-blit386` ship in lockstep as 1.8.0 with no engine API change of their own. Generated games
  gain agent adapters for Zed, Antigravity, Gemini CLI, OpenCode, Codex, and GitHub Copilot on top of Claude Code and
  Cursor, all sharing one skills folder and one shell-safety guard core (the Zed paste-in snippet also denies
  `checkout --`, `restore`, and `clean`); Cursor loads the kit skills on its own; a `.claude/launch.json` for the Claude
  desktop preview; the kit hooks format one file per edit and refuse agent edits to any `.lock` file; the Biome schema
  version is no longer pinned in scaffolded games; generated Claude settings pre-approve the `blit386-docs` MCP server,
  and `blit doctor` warns when a set-up assistant has no docs config; scaffolded games and the repo tooling work on
  Windows. The blit386.dev docs MCP server adds a `get_doc_page` tool with absolute URLs, publishes a build-a-game
  section, and ranks search by distinct matched terms (two-letter terms such as `ui` and `2d` now match). See
  [GitHub Releases](https://github.com/blit386/blit386/releases) for the full notes.

### Fixed

- A pointer press is no longer lost on a display faster than `targetFPS`. A click that landed in a render frame with no
  fixed update used to roll over before `update()` could read it, so `BT.isPressed(BT.BTN_POINTER_A)` and the other
  pointer buttons missed it. The press now carries to the next frame that runs `update()`. See
  [Frame-timing semantics](guide-input.md#frame-timing-semantics).
- A pointer event with an empty `pointerType` (synthetic events from test harnesses and agents usually omit it) is now
  routed to the mouse slot instead of falling into the touch branch and being dropped. Synthetic touch or pen events
  must set `pointerType` explicitly. See
  [Test state for agent play-testing](api-core.md#test-state-for-agent-play-testing).

## 1.7.1 - 2026-09-27

### Added

- Seeding from the URL: opening a page with `?seed=N` seeds `BT.random` automatically, applied right before the demo's
  own `init()` runs so a `BT.randomSeed()` call there still wins. The parameter is read in release builds too, since a
  seed in a shared bug-report URL is the point; only safe integers are accepted, anything else keeps the time seed. See
  [Random](api-random.md) and [the random guide](guide-random.md#seeding-from-the-url).
- `BT.captureFrame()` and `BT.downloadFrame()` accept a new `{ size: 'display' }` option to capture the exact logical
  `BT.displaySize` frame instead of the `BT.outputSize`-matched default. See
  [Frame capture](api-rendering.md#which-size).

### Fixed

- `BT.cameraReset()` now clears the cached camera offset so a reset persists into the next render frame; previously the
  engine silently re-applied the stale pre-reset offset on the following frame. See
  [Camera](api-camera.md#camera-persists-across-zero-update-frames).
- Touch devices now unlock audio: the unlock listener covered `touchstart`, which never counts as a user activation for
  touch input, and a stuck in-flight guard dropped every gesture after the first failed attempt. Audio now unlocks on
  `pointerdown`, `pointerup`, `touchend`, or `keydown`, retrying on each gesture. See
  [Locked vs. unlocked](guide-audio.md#locked-vs-unlocked).
- The software backend now rejects display-size and shortcut captures still pending when it re-initializes, matching the
  WebGPU backend, instead of settling them from the rebuilt scene.

## 1.7.0 - 2026-09-11

### Added

- Reduced motion: `BT.isReducedMotionPreferred` reads the browser's `prefers-reduced-motion` setting, and the optional
  `IBTDemo.onReducedMotionChange(prefersReduced)` hook fires when it changes mid-session - the preference can flip while
  a game is running, the same way orientation can. `?reducedmotion` and `?noreducedmotion` are valueless URL flags for
  testing either state without changing OS settings or emulating a media query in devtools. Cutting your own animation
  fidelity, screen shake, or particle counts stays a game concern; the engine supplies the getter and the hook. The
  built-in splash already honors it, holding a static frame instead of animating. See [Core](api-core.md#reduced-motion)
  and [the splash guide](guide-splash.md#reduced-motion).
- `Palette#fillBlock(start, source, transform)`: writes `transform(source[i], i)` into slot `start + i` for every source
  color and returns the next free slot, so consecutive blocks chain. Each write delegates to `set()`, inheriting its
  validation including the rule that slot 0 stays transparent. It collapses the
  `palette.set(start + i, transform(baseColors[i]))` loop that transformed sprite color blocks kept spelling out by
  hand. See [Palette](api-palette.md#fill-a-block-of-slots).
- `window.BT`: once `bootstrap()` finishes, the `BT` namespace is assigned to `window.BT`, so the browser console can
  drive a running game (`window.BT.captureFrame()`). It follows `BT.isDevMode` by default, with
  `BootstrapOptions.exposeGlobal` overriding in either direction, and the assignment goes through the engine's existing
  `globalThis` guard so an SSR or Node import stays inert. See [Core](api-core.md#bootstrap).
- `BT.pointerPosTo(out, slot?)` and `BT.pointerDeltaTo(out, slot?)`: allocation-free counterparts to `pointerPos()` /
  `pointerDelta()`, which mint a fresh `Vector2i` on every call. They write into a scratch vector you allocate once and
  return it, so a demo reading pointer state more than once per frame stops churning garbage. Both write `(0, 0)` under
  the same conditions the allocating pair returns `Vector2i.zero()`, and the slot argument now trails the out param. See
  [Input guide](guide-input.md#zero-allocation-reads).
- `BT.systemFont`: a live reference to the same `BitmapFont` instance `BT.systemPrint` draws with, so it can be handed
  to `BT.printFont` or queried directly. Alongside it, `BitmapFont#codePoints` returns every Unicode code point a font
  defines a glyph for, ascending, derived live from the same glyph map `getGlyph()` and `hasGlyph()` read - a font's
  coverage is now enumerable instead of something to guess at. The system font's own 174-glyph coverage is documented in
  full. See [Rendering](api-rendering.md#system-font) and
  [Bitmap Fonts guide](guide-bitmap-fonts.md#listing-covered-characters).
- Dev-mode frame capture shortcuts: F9 copies the current frame to the OS clipboard and Shift+F9 downloads it as a
  timestamped PNG. Both save at logical `BT.displaySize` rather than `BT.outputSize`, resolved from the palette-indexed
  scene buffer, so every logical pixel stays a single output pixel - which also means both bypass display-tier
  post-process effects such as scanlines, vignette, and bloom. `HardwareSettings.isFrameCaptureShortcutEnabled` governs
  them: unset means enabled in development and disabled in release, `true` keeps them in a production build, `false`
  frees both keys. The public `BT.captureFrame()` / `BT.downloadFrame()` are untouched and still match `BT.outputSize`.
  See [Core](api-core.md#hardware-settings).

### Changed

- The engine hot-path pass: per-frame and per-call allocations are gone from `SoftwareRenderer` (per-pixel and
  per-blit), sprite batching (per-quad UV objects), the `BT` draw-call wrappers (per-call closures), gamepad polling
  (now once per frame, reusing its axis arrays), pointer handling (cached canvas bounding rect), the overlay draw path,
  and `GameLoop`'s rAF callback; the palette also skips its GPU re-upload on ticks that mutate nothing. No public API
  changed, so existing games collect this by upgrading and nothing else. `BT.pointerPosTo` / `BT.pointerDeltaTo` above
  are the only part of the pass with new surface.

## 1.6.0 - 2026-09-01

No changes to blit386's public API this release. The version bump is lockstep with `@blit386/kit` and `create-blit386`,
which shipped a `blit386.dev` docs MCP server into every scaffolded game and this repository's own root, replaced the
website's `unsafe-inline` script policy with a per-request CSP nonce, and closed a symlink-safety gap in the kit's file
operations. See [the release blog post](https://blit386.dev/blog/mcp-release-1-6-0) or
[GitHub Releases](https://github.com/blit386/blit386/releases/tag/1.6.0) for the full picture.

## 1.5.0 - 2026-08-11

### Added

- Seeded random: the `Random` class (a mulberry32 PRNG) plus `BT.random` and `BT.randomSeed(seed)` on the facade.
  `BT.random` is a live reference to one shared instance, time-seeded at singleton creation, so the engine default is
  deterministic the moment you seed it. Beyond `next()` / `float()` / `int()` / `intInclusive()` it carries the draws
  games actually reach for - `bool`, `sign`, `pick`, `shuffle` / `shuffleInPlace`, `weighted`, `angle`, `gaussian` - and
  spatial helpers `insideRect`, `pointInRange`, `direction4`, `direction8`, each with an allocation-free `*To(out)`
  variant. Stream control is `seed`, `seedValue`, `getState`, `setState`, `clone`, and `fork`. Prefer it over
  `Math.random()`, which cannot be seeded. See [Random](api-random.md) and [Random guide](guide-random.md).
- Coordinate hashing: `hash1i` / `hash2i` / `hash3i` return an unsigned 32-bit value and `hash1` / `hash2` / `hash3`
  return the same value scaled into `[0, 1)`. These are stateless spatial lookups - identical coordinates and seed
  always give an identical result - so a chunked or procedural world needs no stored generator per chunk.
- Pattern noise: `ValueNoise`, `PerlinNoise`, and `SimplexNoise`, each seedable and sampling to approximately `[-1, 1]`.
  Value and Perlin expose `noise1D` / `noise2D` / `noise3D` and the matching `fbm*`; Simplex is 2D and 3D only. fBm
  defaults to `octaves = 4`, `persistence = 0.5`, `lacunarity = 2`, with octave amplitudes normalized so the sum stays
  in range. Distinct from the post-process `Noise` display effect, which is unrelated GPU grain.
- Full easing curve library on `EasingFunction` / `applyEasing`: sine, cubic, quartic, quintic, expo, circ, back,
  elastic, and bounce families (in / out / in-out), alongside the existing linear and quadratic (`ease-*`) curves. Math
  matches RetroBlit's `Ease` class.
- `interpolate(easing, start, end, t)` for `number`, `Vector2i`, `Color32`, and `Rect2i`. Integer types round to the
  nearest component; `Color32` channels also clamp to `[0, 255]`.
- `BT.paletteFadeExposure(target, durationMs, options?)`: a palette fade shaped like an in-camera iris pull rather than
  a post-production crossfade. It interpolates each RGB channel in linear light instead of in encoded values (which is a
  straight scaling of light when one end of the fade is black), and offsets each entry's schedule by its luminance, so
  bright entries rise first and hold longest while dark entries arrive late and crush early - toe and shoulder behavior
  from one knob, `highlightLead` (`0` is a plain linear-light fade, default `0.5`) on the exported `ExposureFadeOptions`
  bag. Every entry still lands exactly on the target, so nothing drifts. Note the effect is per palette index, not per
  pixel. See [Palette](api-palette.md#exposure-fade) and [Palette guide](guide-palette.md).
- `Color32#toLinear` / `#toSrgb`, plus `#toLinearInPlace` / `#toSrgbInPlace`, converting between encoded sRGB and linear
  light with the real sRGB piecewise transfer function (straight toe below the 0.04045 breakpoint), not a bare 2.2
  power. Channels stay 8-bit, so treat linear light as a working space, not a storage format.
- `BT.isDevMode`: engine-level dev vs. release build detection. Resolves from the `blit386/vite` plugin's runtime
  marker, falling back to a live Vite HMR context, otherwise release. The plugin now sets that marker as a second
  responsibility beyond hot reload. See [Core](api-core.md#dev-vs-release-mode) and
  [Hot Reload](guide-hot-reload.md#the-blit386vite-plugin).
- The BLIT386 splash: a logo bitmap fading in on its own 16-step gray ramp, holding, and fading out before the game's
  first frame. Shown in release builds by default and disabled in development by default, with
  `HardwareSettings.isSplashEnabled` and the `?splash` / `?nosplash` URL flags to override either default. It doubles as
  a loading screen - the game's `init()` runs concurrently and the hold extends until it settles - and hands off into
  the game's palette with a single continuous `BT.paletteFadeExposure`, so there is no cut. Any key, click, or tap
  skips, and that press is swallowed. New getters `BT.splashState` (a `SplashState`) and `BT.isSplashVisible`, plus
  `splashColorDark` / `splashColorLight` for the ramp endpoints. The pixelated dissolve is WebGPU-only; the software
  backend gets the plain fade. See [the splash guide](guide-splash.md) and [Core](api-core.md#splash-state).
- `BitmapFont` fallback-glyph support: a `.btfont` file (or the built-in system font) can include a glyph keyed by
  `U+FFFD` (the Unicode replacement character), and it is substituted for any character missing its own glyph instead of
  the character silently vanishing. See [Bitmap Fonts guide](guide-bitmap-fonts.md#fallback-glyph).
- The built-in system font (`BT.systemPrint`) gained 79 extra glyphs beyond plain ASCII: the `U+FFFD` fallback glyph
  above, an en dash and em dash, inverted Spanish punctuation (`¿`, `¡`), media/UI icons (play, stop, pause, record,
  enter, checkmark, bullets and circles, a heart), the four cardinal and four diagonal arrows, uppercase Greek letters,
  three music notes, a few symbols (`×`, `…`, `°`), and 14 reserved Private Use Area placeholders held open for future
  glyphs. See `scripts/system-font-extra-chars.mjs` in the engine source for the full list and each glyph's atlas
  position.

### Changed

- `BitmapFont.getGlyph()` / `getGlyphByCode()` (and `measureText()`, which now shares their lookup) substitute the
  font's fallback glyph for a missing character instead of returning `null` and silently skipping it, when the font
  defines one. `hasGlyph()` is unchanged - it still reports true glyph presence, not fallback coverage.

### Fixed

- The engine overlay's top-left title label (`BT.systemPrint`-rendered, top bar) no longer corrupts demo titles built
  with an en dash (`"BLIT386 Demo - Hypercube"`, this project's current title format). The label-shortening regex only
  matched the legacy ASCII-hyphen numbered format, so every current title fell through without shortening into the
  system font, which lacked a glyph for the en dash - the character vanished and the following characters overdrew the
  ones before them.

## 1.4.0 - 2026-07-23

### Added

- Engine-side hot-reload runtime: `registerHotReload` (wired automatically by the `blit386/vite` plugin), an optional
  `IBTDemo.onHotReload(context)` hook, and a tiered hot-swap - a method-only prototype swap when only method bodies
  changed, a full re-init when `init()` or the constructor changed, and a full page reload when hardware settings
  changed. Demo/game state persists across method and re-init swaps: ticks, camera, palette, and palette effects are
  never reset. This lands the engine half of BLIT386's HMR support; adoption in `blit386-demos`/`create-blit386` ships
  in follow-up releases.
- `blit386/vite` dev-server plugin: `import { blit386 } from 'blit386/vite'` in `vite.config.ts` appends the hot-reload
  registration snippet to a demo/game's entry module (skipped in production builds) and broadcasts asset changes under
  configured asset directories (default `public/`) as `blit386:asset-changed` HMR events, falling back to a full page
  reload for an unrecognized asset extension. Ships as a second build entry (`dist/vite.js`/`.cjs`/`.d.ts`) with zero
  runtime dependency on `vite` itself.
- Engine-side asset hot-replace: `AssetLoader.evict`, plus internal routing in `HotRuntime.handleAssetChanged` for
  `blit386:asset-changed` events. A changed image, audio, or `.btfont` file under `public/` updates the running demo in
  place - sprite sheets swap their texture (calling `indexize()` against the active palette when needed), audio clips
  swap their decoded buffer (stopping SFX voices on the old buffer and restarting the music player if the replaced clip
  is the current track), and bitmap fonts rebuild their glyph tables and texture - all without a page reload. Adoption
  in `blit386-demos`/`create-blit386` ships in a follow-up release.
- Asset loading progress: `BT.loadingAssetsCount` is polled once per frame as a combined image+audio signal (the sum of
  `AssetLoader.loadingCount` and `AudioClip.loadingCount`) to drive a loading spinner or progress bar until it returns
  to `0`. `SpriteSheet.status` (`'loading' | 'ready' | 'failed'`) and `SpriteSheet.progress` expose per-sheet hot-reload
  replacement state; `progress` is coarse-grained (`0` or `1.0`, not a percentage).

### Fixed

- Calling `bootstrap()` a second time while already initialized no longer silently starts a second, unstoppable
  `GameLoop`. With the `blit386/vite` plugin installed and a hot-reload context registered, a second call now routes to
  a hot swap instead; without one, it logs an error and returns `false`.
- Running under `?backend=software` no longer forces a full page reload on every hot-swappable edit. The Tier 3
  hardware-settings check now accounts for the URL override on both sides of the comparison, so only a genuine
  `configure()` change triggers a reload, matching the behavior already seen under the default `webgpu` backend.
- The `blit386/vite` plugin now syntax-checks a plain `.js`/`.mjs` entry module before injecting the hot-reload snippet.
  Vite's own default transform pipeline excludes those extensions from server-side parsing, so a broken entry module
  previously surfaced only as a silently caught client-side error - Vite's error overlay never appeared. `.ts`/`.mts`
  entries are unaffected; they already get real syntax validation from Vite's own transform.
- `canvas.style.touch-action` was hardcoded to `none` on attach, blocking touch tap-hold-scroll past the canvas even
  when `HardwareSettings.isCapturingPointerScroll` was left at its default `false`. It is now gated by the same flag:
  `none` while pointer scroll capture is active (configure-time opt-in or the overlay's palette-band force), `pan-y`
  otherwise, updated live as either source of capture changes.

## 1.3.1 - 2026-07-19

### Added

- Opt-in keyboard scroll capture via `HardwareSettings.isCapturingKeyboardScroll` (default `false`). When enabled,
  canvas `keydown` for arrow keys, Space, PageUp/PageDown, Home, and End calls `preventDefault()` so games can map those
  keys without scrolling the host page.
- Opt-in screen wake lock via `HardwareSettings.isWakeLockEnabled` (default `false`). When enabled, the engine requests
  a screen wake lock after a successful `init()` to prevent mobile browsers from dimming or locking the screen during
  active gameplay, and re-acquires it automatically once the page returns to the foreground. Silently no-ops on browsers
  without the Wake Lock API.
- Screen orientation detection and optional lock: `BT.screenOrientation` reads the current `screen.orientation.type` (or
  `null` when unavailable); optional `IBTDemo.onOrientationChange(type)` fires on rotate;
  `HardwareSettings.preferredOrientation` (`'landscape' | 'portrait' | 'any'`, default `'any'`) attempts
  `screen.orientation.lock()` after init. Lock failures are silent no-ops (for example on iOS Safari).
- `HardwareSettings.isOverlayToggleHitDebugVisible` (default `false`) draws a 1 pixel outline of the overlay's
  bottom-left `17×13` toggle hit region, for tuning the hit zone.

### Changed

- Pointer wheel capture is opt-in via `HardwareSettings.isCapturingPointerScroll` (default `false`). Canvas wheel events
  no longer call `preventDefault()` by default, so host pages can scroll while the pointer is over the canvas. Demos
  that map `BT.pointerScrollDelta` must set the flag. The overlay palette grid still forces capture while the pointer is
  over its band.
- The overlay's bottom-left toggle hit region shrinks from `48×48` to `17×13` pixels, matching the visible toggle icon
  more closely.

## 1.3.0 - 2026-07-13

The audio release: the engine gains a full sound subsystem, from bus mixing to procedural synthesis, plus render-time
interpolation for smoother motion between fixed update steps.

### Added

- Audio subsystem with a three-bus mixer (`sfx` and `music` feed `main`, which feeds the destination), per-bus volume,
  mute, and fades, and honest browser autoplay-gesture unlock tracking: `BT.audioVolumeSet` / `BT.audioVolumeGet`,
  `BT.audioMuteSet` / `BT.isAudioMuted`, and the `BT.isAudioUnlocked` getter.
- `AudioClip` asset: streamed `fetch` and decode with byte-accurate progress, resolved-URL caching with
  concurrent-request deduplication, and ordered fallback URL lists for browsers that cannot decode the first choice.
- Sound-effect playback through a fixed-size voice pool with priority-based voice stealing: `BT.soundPlay`,
  `BT.soundStop`, `BT.isSoundPlaying`, per-voice `BT.soundVolumeSet` / `BT.soundPitchSet` / `BT.soundPanSet` (plus
  getters), and generational `SoundRef` handles. `HardwareSettings.audioVoices` (default `16`, range `1`-`64`) sizes the
  pool.
- Deterministic procedural synthesis via `AudioClip.synth(params)` - waveforms, an ADSR envelope, a linear pitch sweep,
  vibrato, and noise mixing, rendered on the CPU with no source file - plus a preset library `BT.synthPreset` (`jump`,
  `pickup`, `explosion`, `laser`, `hit`, `blip`).
- Crossfading music playback with configurable fade, overlap, and loop points: `BT.musicPlay`, `BT.musicStop`,
  `BT.musicVolumeSet` / `BT.musicVolumeGet`, and the `BT.isMusicPlaying` getter.
- Overlay audio meters: a per-bus level band with a voices used/total, steal, and drop readout, gated by
  `HardwareSettings.isOverlayAudioMetersEnabled` with lazy opt-in metering - no metering cost is paid unless the flag is
  set.
- `BT.renderAlpha` getter: the fractional interpolation factor in `[0, 1)` between fixed `update()` steps, for smoothing
  render state on high-refresh displays. See the new game-loop smoothing guide.

### Changed

- Overlay engine-label separators now render as gap-colored dividers, and numeric overlay fields are padded to a fixed
  width so the dividers no longer drift frame to frame.
- Published documentation moved to a site-first workflow (blit386.dev): Fumadocs components, Twoslash-checked code
  blocks, self-maintaining per-page version badges, and a generated per-symbol API history.

### Fixed

- The camera offset now persists across render frames that run zero `update()` steps, so scrolling no longer snaps back
  on high-refresh displays.
- WebGPU frame capture requests `COPY_SRC` canvas usage, fixing `BT.captureFrame()` / `BT.downloadFrame()` on backends
  that require it.
- `BT.systemPrintMeasure()` returns a fresh size object on every call instead of mutating a shared instance.
- The engine overlay's toggle key press is now sampled during the fixed-update tick instead of the render phase, fixing
  intermittently dropped toggle presses under rapid input on high-refresh displays.

## 1.2.1 - 2026-06-20

### Fixed

- Breaking: `KeyboardInput` now buffers press and release edges into `pendingPress`/`pendingRelease` queues, consumed by
  `endUpdate()` at the fixed update boundary. On 120+ Hz displays with a 60 FPS target, fast taps between fixed update
  steps were previously dropped silently. `endFrame` is deprecated and forwards to `endUpdate`.
- Stray `keyup` events for keys that were never held down no longer fire a released edge.

### Changed

- "See also" cross-reference sections added or expanded across 16 documentation files; `README.md` rewritten with a
  beginner-first voice.

## 1.2.0 - 2026-06-19

Package and API rename - the engine is now published as `blit386` (previously `blit-tech`).

### Changed

- Breaking: npm package renamed from `blit-tech` to `blit386`. Update import paths and `package.json` dependencies.
- Breaking: Public demo interface renamed from `IBlitTechDemo` to `IBTDemo`.
- Breaking: Default canvas ID changed from `blit-tech-canvas` to `blit386-canvas`; default frame-capture filename
  changed to `blit386-capture.png`.

### Fixed

- `GPUTextureUsage` was evaluated at module load time via a static import of the WebGPU renderer, crashing non-WebGPU
  browsers (including Firefox on Linux) before the Canvas 2D fallback could activate. Access is now inlined at call
  sites.

## 1.1.1 - 2026-06-07

### Fixed

- `WebGPURenderer` was imported statically, evaluating `GPUTextureUsage` at module load time. Firefox and any other
  browser without WebGPU globals crashed before the Canvas 2D fallback had a chance to run.

### Changed

- Boolean queries and predicate methods normalized to `is*`/`has*` conventions: `isDown`, `isPressed`,
  `isPointerActive`, `isEqual`, `isContaining`, `isIntersecting`. `HardwareSettings` config flags renamed to
  `isOverlayEnabled`, `isDetectingDroppedFrames`, and so on. Deprecated aliases keep the previous names working - see
  the [Deprecation Timeline](reference-deprecations.md).
- Asset system structural refactor across `BitmapFont`, `SpriteSheet`, `Palette`, `PaletteEffect`, and `SystemFont` -
  internal only, no public API change.
- Documentation corrected and expanded across 45+ files; a new overlay guide added.

## 1.1.0 - 2026-05-30

The overlay release: the old software-mode ticker is replaced by a full engine HUD subsystem.

### Added

- New `src/overlay/` subsystem: a toggle-able bar stack with a live palette swatch grid.
- Scrolling timing chart with configurable grid lines (`gridPaletteIndex`), severity tints for dropped frames and
  high-latency spikes, and scrolling event tags via `BT.assignTag()`.
- WebGPU renderer pipeline diagnostics in the timing snapshot; a software-renderer diagnostics bar in the overlay.
- `BT.requestedBackend` getter for the resolved init backend, fixed even after a WebGPU-to-software fallback.

### Changed

- Breaking: `HardwareSettings.renderer` renamed to `backend`; the URL override is now `?backend=software`.
- Breaking: `canvasDisplaySize`/`maxCanvasDisplaySize` replaced by `drawingBufferSize`/`maxCanvasSize`.
- Breaking: every `statsOverlay*` setting, the `statsOverlayRows()` hook, and the `StatsOverlay*` exported types drop
  the `stats`/`StatsOverlay` prefix (for example `overlayEnabled`, `overlayRows()`, `OverlayRow`).

## 1.0.5 - 2026-05-21

### Added

- MCP preflight infrastructure with documented offline fallbacks; a CI dependency audit on every PR.

### Changed

- `configure()` now accepts a partial `HardwareSettings` object - demos can override just `targetFPS` without spelling
  out every field. The engine merges the result with `defaultConfig()` via the new exported `mergeHardwareSettings()`.

### Security

- `.btfont` embedded textures must now use `data:image/png;base64` with a 512 KiB payload cap; glyph metrics are
  validated before atlas decode begins. A new `AssetLimits` module centralizes these constants.

## 1.0.4 - 2026-05-17

`BT` namespace read-only properties changed from methods to ES getters.

### Changed

- Breaking: call parentheses dropped from every `BT` read-only accessor - `BT.displaySize()` becomes `BT.displaySize`,
  `BT.ticks()` becomes `BT.ticks`, and so on across `deltaSeconds`, `timeSeconds`, `pointerScrollDelta`, `gamepadCount`,
  and `inputString`.
- Breaking: four accessors renamed - `fps()` to `BT.targetFPS`, `getActiveBackend()` to `BT.activeBackend`,
  `paletteGet()` to `BT.palette`, `cameraGet()` to `BT.camera`.

### Added

- New getters: `BT.canvasDisplaySize` and `BT.outputSize` (`canvasDisplaySize ?? displaySize`).

### Security

- `RenderLimits` and `AssetLimits` cap render and asset dimensions before any GPU or buffer allocation. pnpm 10
  supply-chain hardening enabled (`minimum-release-age`, `block-exotic-subdeps`, `strict-dep-builds`). CI action tags
  pinned to commit SHAs.

## 1.0.3 - 2026-05-16

First stable release, closing out the 0.2.x prototype arc. The rendering stack is palette-first end to end, the input
system is complete across pointer, keyboard, and gamepad, and the `BT` namespace reaches its stable shape.

### Added

- Palette-first rendering pipeline: an `r8uint` framebuffer stores one palette slot per pixel; a
  `PaletteResolveUpscalePass` converts to RGBA immediately before output.
- Canvas 2D `SoftwareRenderer` fallback, activating automatically when WebGPU is unavailable: palette rendering,
  Bresenham lines, indexed sprite blits, bitmap text. Post-process effects throw with a redirect to the WebGPU backend.
- Complete input system: `PointerInput` (mouse plus 3 touch/pen slots), `KeyboardInput` (edge detection, tick repeat,
  text input buffer), and `GamepadInput` (dead-zone-filtered axes, per-player connectivity), all sharing the `BTN_*`
  bitmask API.
- Stackable post-process effect chain: pixel-tier effects run on the palette-index buffer, display-tier effects run on
  the upscaled RGBA output. Pre-configured `crtPipBoy`, `amber`, and `green` presets included.
- `Palette` class with 256-color support, serialization, named indices, and a dirty flag that auto-propagates mutations
  to the GPU.
- Frame capture to PNG via GPU readback (`BT.captureFrame()`, `BT.downloadFrame()`).
- Built-in 6×14 system font with `BT.systemPrint()` / `BT.systemPrintMeasure()` - render text without loading external
  font files.
- `Timer` utility for fixed-timestep interval checks in update loops.

### Changed

- Breaking: `IBlitTechGame` renamed to `IBlitTechDemo`; `bootstrap()` accepts a demo class rather than a game class;
  default canvas ID changed from `game-canvas` to `blit-tech-canvas`.
- Breaking: `BT.initialize()` and `IBlitTechDemo.initialize()` shortened to `init()` across the entire engine lifecycle.
- Breaking: `IBlitTechDemo.queryHardware()` renamed to `configure()` and made optional; omitting it falls back to
  `defaultConfig()` (320×240 display, 640×480 canvas, 60 FPS, nearest-neighbor upscale).
- Breaking: `Color32.white()`, `black()`, `transparent()`, and the other color-primary statics converted from
  zero-argument methods to static getters returning frozen singletons - drop the call parentheses.
- `BTAPI` split into three focused modules: `GameLoop` (fixed-timestep accumulator), `WebGPUContext`
  (adapter/device/context setup), delegated to by `BTAPI` itself.

### Removed

- Obsolete WebGPU-only bootstrap helpers: `checkWebGPUSupport`, `detectBrowser`, `getWebGPUInstructions`,
  `buildErrorPreviewEntries`, `previewWebGPUErrors` - superseded by the `SoftwareRenderer` auto-fallback and a shared
  `errorMessages.ts` module.

## 0.2.0 - 2025-12-22

Pre-release published under the original `blit-tech` package name.

### Added

- Bootstrap utilities for streamlined game initialization.
- CI checks: commit message linting, bundle size monitoring, documentation link validation, spell checking with cspell.

## 0.1.0 - 2025-12-13

Initial pre-release published under the original `blit-tech` package name.

### Added

- Display size and tick counter APIs on Core.
- Cache-checking APIs in `AssetLoader`.
- Variable-width bitmap font system with the `.btfont` format.
- `ImageBitmap` support and a `destroy()` method on `SpriteSheet`.
- Enhancements to `Color32`, `Rect2i`, and `Vector2i`.

## See also

<Cards>
  <Card title="GitHub Releases" href="https://github.com/blit386/blit386/releases">Full release notes with dependency and CI details.</Card>
  <Card title="Deprecation Timeline" href="/docs/reference/deprecations">Renamed API flags and removal schedule.</Card>
  <Card title="Getting Started" href="/docs/getting-started">Install the current version.</Card>
  <Card title="API: Core" href="/docs/api/core">Current bootstrap and BT namespace reference.</Card>
</Cards>
