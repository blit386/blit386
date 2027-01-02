# blit386-demos

Interactive demos and examples for BLIT386, a palette-first WebGPU retro engine for TypeScript - 56 demos today, one
file each under `src/`. Deployed to demos.blit386.dev via Cloudflare Pages (`wrangler.jsonc` names the project and
`dist/`; response headers come from `public/_headers`, explained in `docs/SECURITY-HEADERS.md`). The engine is consumed
as `workspace:*` from the sibling `packages/blit386` package in this monorepo.

Shared monorepo conventions (no emoji, dash typography, American English, commit format, DCO, `main` protection, compact
tables, …) live in the root [`CLAUDE.md`](../../CLAUDE.md) - read together with this file.

## Critical Rules

- Integer coordinates - all rendering uses `Vector2i` and `Rect2i`
- Plain JavaScript - ES2022, never TypeScript, even for a "small" helper
- Beginner-friendly comments - see Documentation Style below. This is the point of the package, not a nicety
- Mutation is fine here - demo classes mutate instance state in `update()` / `render()` for performance. The general
  prefer-immutability default does not apply to per-frame demo state
- No JSDoc in demo content: these files are tutorials, not library code. The only `/** */` forms allowed in `src/*.js`
  are one-line type annotations (`/** @type {Palette | null} */`) and `/** @typedef {import('blit386').X} X */` lines,
  kept so editors still offer completion. Everything else - descriptions, `@param`, `@returns`, `@throws`,
  `@implements` - is written as plain `//` comments in human language (see Documentation Style). Console logging is
  allowed. Clarity beats ceremony
- Shared literals live in `src/shared/` - plain JS has no compiler backstop, so a label, state name, or type string
  compared in more than one demo gets one exported constant beside `ui-theme.js` and `post-process-backend.js`, never a
  re-typed copy per demo. Shared policy: root `.claude/rules/named-constants.md`

## Layout

One demo per file under `src/`, and that file is the single source of truth - no `demos/` directory exists on disk. The
`virtual-demos` Vite plugin serves each at `/demos/<slug>.html` in dev; the production build flattens them to
`https://demos.blit386.dev/<slug>`. That difference is a build-time value, not runtime sniffing: `virtual-demos` stamps
`data-page-suffix` onto `<body>` (`.html` in dev, empty in the build) and `_partials/demo-shell.js` appends it in
`urlFor()`, so the shell's `history.pushState` URL and its iframe `?embed&source` src are extensionless in production.
`src/shared/` holds the UI kit and cross-demo helpers, `public/` static assets (including `favicon.svg` and the
committed `social/` OG cards and the `shots/` captures), `_partials/` the shared HTML template, the page footer
(`footer.html`, substituted for `{{footer}}` under every demo source and under the site index) and shell scripts,
`plugins/` the Vite plugin plus the order and vintage-URL registries, the social/SEO head builder (`social-meta.js`) and
its shared `html-escape.js`, `scripts/` the check, generate, and capture scripts plus the `playwright-session.mjs` and
`cli-args.mjs` helpers the capture scripts share, and `_shots/` the `/shots` capture gallery page: its template, styles,
pose table, and the in-browser capture engine (`shots.js` is the entry, `capture.js` the engine, `capture-mode.js` the
dev-only wiring, `review-mode.js` the diff and findings aids). `virtual-demos` serves it at `/shots`, the build emits
`dist/shots.html`, and it is never a demo. The same directory holds the public demo sheet at the site index
(`sheet.html`, `sheet.js`, `sheet.css`, and the pure, tested `sheet-entries.js`): one committed `display` capture per
nav-visible demo, each tile a link into the shell, under the demo pages' banner with a name filter on the right,
rendered by `gallery.js` in link mode (its optional `tileLink` hook) with none of the capture, lint, diff, or findings
features loaded. `sheet.css` builds on `layout.css` alone and never loads `shots.css`, so review-page styling cannot
leak onto the public page. `virtual-demos` picks the tiles from the committed `manifest.json` and embeds them in the
page, so there is no runtime fetch and a broken manifest fails the build; it serves the page at `/` in dev and the build
emits `dist/index.html`; unlike `/shots` it is indexable and carries the `buildSocialMeta` head block. `index` and
`shots` are both in `RESERVED_SLUGS`.

`public/examples/` holds the blit386.dev homepage's example games, which are not demos: each is a chat app's single-file
game (`<slug>.html`, never edited; no formatter touches `.html`) plus its `<slug>.json` metadata, which the website
validates at build time. They import the engine from jsDelivr, so `public/_headers` gives `/examples/*` its own CSP -
see `docs/SECURITY-HEADERS.md`, Example games.

Filenames are number-free kebab-case (`basics.js`, `sprite-effects.js`); the first path segment must start with a
letter, so legacy `001-topic.js` names are rejected. Navigation order is **not** derived from the filename - it comes
from `DEMO_ORDER` in `plugins/demo-order.js`.

## Adding a New Demo

1. Create `src/<topic>.js` with the standard demo class pattern (`configure?`, `init`, `update`, `render`, then
   `bootstrap(Demo)`) and beginner-friendly comments. The `/demos-new` skill scaffolds the shape.
2. Append the slug to `DEMO_ORDER` in `plugins/demo-order.js`. Required - otherwise the registry check fails and the
   demo is only soft-appended after the ordered entries.
3. No `vite.config.js` edit, HTML file, or vintage-map entry is needed for a brand-new slug. On a **rename**, update the
   vacated slug's target in `VINTAGE_URLS` (`plugins/demo-vintage-urls.js`) and add a mapping for the old public path so
   bookmarks keep working.
4. Run `pnpm run check:demo-registry` so disk, order, and vintage sets stay consistent.
5. Add the demo to the `## Demos` list in `README.md` under the right category, using the hosted URL. Enforced, not
   merely expected: `check:demo-registry` fails on a missing, duplicated, or dangling README entry, naming the slug.
6. Run `pnpm run capture:shots -- --demos <slug>` and commit the PNGs so the `/shots` gallery and the site index show
   it. A demo without a clean `display` capture is silently missing from the site index.

The demos listed in `FIRST_GAME_EXAMPLES` (`packages/website/scripts/sync-kit-pages.mjs`) are also published, full
source and `@description`, as example pages on blit386.dev for agents building a first game. Editing, renaming, or
removing one of them makes that mirror stale: run `pnpm run sync:docs` in `packages/website` and commit the result. The
website script imports `buildRegistry()` from `plugins/demo-registry.js`, which the website type-checks under its
stricter config.

The page title defaults to `BLIT386 Demo – Title Cased Topic` (en dash; the sidebar `navLabel` also uses an en dash).
Override with a `// @pageTitle Custom Title` comment in the file header.

Three header tags are parsed out of the first `HEADER_SCAN_BYTES` (2000) of each demo file by
`plugins/demo-registry.js`:

| Tag | Required | Purpose |
| --- | --- | --- |
| `@pageTitle` | no | Overrides the derived `<title>` and nav label |
| `@description` | **yes** | One line, 60-104 characters, ending in a period. Feeds the meta description, `og:description`, and the JSON-LD `description` |
| `@ogScale` | no | `auto` (default), `integer`, or `fit` - how `scripts/capture-og-image.mjs` frames this demo's social card |

All three are single-line: the patterns stop at the first newline, so a wrapped value truncates rather than failing.
`pnpm run check:demo-registry` is the gate - it fails on a missing `@description`, one outside the length range, one
without sentence-final punctuation, and on an `@ogScale` value that is not a real mode. The 104-character ceiling is the
column budget, not an SEO limit: the tag must fit this repo's 120-column line with its 16-character prefix.

## Social metadata and OG cards

`plugins/social-meta.js` builds the whole social/SEO head block - meta description, `rel=canonical`, two favicon links,
OpenGraph, and a `SoftwareApplication` JSON-LD block - and `plugins/virtual-demos.js` substitutes it into
`{{socialMeta}}` **last** in its replacement chain, through a function replacer, so a `$&` or another placeholder's
literal text inside a description can never trigger a second substitution pass. The function-replacer rule holds for
every placeholder in `renderDemoHtml`, `renderShotsHtml`, and `renderSheetHtml`, not only `{{socialMeta}}`: a plain
string replacement would expand a `$&` or `` $` `` in a `@pageTitle` into template text.

Two rules there are load-bearing rather than stylistic:

- **Every URL is absolute**, built from `SITE_URL` / `NEXT_SITE_URL` in `plugins/sitemap.js`. Vite rewrites `og:image`
  like any other asset reference, and under `base: './'` a root-absolute path becomes `../social/…` for a page built at
  `demos/<slug>.html` - which `flattenDemosPlugin` then moves to `dist/` root, leaving it pointing outside `dist/`.
  Absolute `https://` URLs are skipped as external and survive untouched.
- **The JSON-LD is never HTML-escaped.** Escaping it would put `&quot;` inside a `<script>` body and break every parser.
  Its only transform is `</` → `<\/`, which is a valid JSON escape and stops any description from closing the element.

The favicon links carry `vite-ignore` for the same reason, and `flattenDemosPlugin` additionally rewrites every
`src="../` / `href="../` to `./` so no future public-dir link can fall into that trap.

Cards live at `public/social/og-<slug>.png`, are generated by hand with `pnpm run capture:og` (never in CI), and are
committed. Every capture script pins `(dynamic-range: high)` (`buildHighDynamicRangeScript` in
`playwright-session.mjs`), so a demo that shows `BT.isHDRActive` renders the same on any monitor. The OG script draws
the frame once more with `BT.captureFrame()` before its screenshot, because HDR intensities would clip in the PNG. The
frame on a card is deterministic: `scripts/capture-og-image.mjs` loads the demo at `?embed&capture&seed=1` (the seed
pins `BT.random`; it is `CAPTURE_SEED` in `_shots/poses.js`, which the `/shots` capture sends too) and seeks it with
`BT.renderAt(at)`, where `at` is the first pose of `posesFor(slug)` in `_shots/poses.js` - the same table the `/shots`
gallery uses. The public site-index tile shows that same first pose. When that pose has `keys`, the OG script presses
them after the seek, steps `INPUT_TICKS`, and releases them, exactly like the `/shots` capture, so the card and the tile
agree (keyboard-diagnostic's first pose lights B-L-I-T-3-8-6 this way). To change which moment a card shows, reorder
that demo's poses or give the first pose keys, not the OG script (there is no settle time or override table). Every card
repeats exactly: `seeded-worlds` seeds its own seed picker from `?seed=` when the address carries one, so its right
world and stream panel follow the capture seed too. `buildSocialMeta` falls back to `og-default.png` for any slug
without one, so `og:image` is never a 404.

## Documentation Style

Demo source is written for readers with little or no coding experience. Comments explain what the code does and why,
never just restating it.

- Comment nearly every line or logical block in plain English
- Explain programming concepts as they appear (what `Math.sin()` returns, what `%` does)
- Use analogies where they help ("like looking through a window" for camera offset)
- Never assume the reader knows what a function does from its name
- Short sentences. No jargon unless you explain it immediately
- Write in the imperative, or address the reader as "you". Never "we", "our" or "let's"
- Reference earlier demos when a concept was already covered: "See the Basics demo for X:
  <https://demos.blit386.dev/basics>"

Do this:

```js
// Move the square by adding its speed to its position.
// Think of it like adding steps to where you are standing.
this.pos = this.pos.add(this.speed);

// If the square goes past the right edge of the screen...
// BT.displaySize.x is how wide the screen is in pixels.
if (this.pos.x >= BT.displaySize.x - this.size.x) {
  // Flip the horizontal direction so it bounces back.
  this.speed.x = -this.speed.x;
}
```

Not this:

```js
// Update position.
this.pos = this.pos.add(this.speed);

if (this.pos.x >= BT.displaySize.x - this.size.x) {
  this.speed.x = -this.speed.x;
}
```

When reviewing a demo, check that the comments would make sense to someone who has never written code. A block with no
comment, or a comment that only restates the code, is a quality issue.

Tone: relaxed plain language in most demos. The genuinely complex pieces (`crt-pipboy`, `flurry`, `hypercube`,
`bunnymark`, `game-scene`, `sprite-effects`, `reduced-motion`, `test-state`, `keyboard-diagnostic`, `basics-enhanced`,
`logo-lowres`, `palette-exposure-fade`, `neon-patrol-hdr`) use standard technical writing instead. Never mention an age
or an audience in the text itself.

### Comment format

- The file header is one `/* ... */` block: a blank line, the title line (`Demo Name: one-sentence summary.`), the
  `@description` line (plus `@pageTitle` / `@ogScale` when needed), a blank line, `Part of the BLIT386 demo series.`,
  then `Prerequisites:` (two-space `- Name: URL` bullets, series order), `Live version:`, `Guides:` (real
  `blit386.dev/docs/guides/` pages, list form even for one), `Reference:` (`blit386.dev/docs/api/` pages), a `---`
  separator, and the body. The body uses UPPERCASE headings underlined with hyphens of the same length, in the order
  `WHAT YOU WILL SEE`, `WHAT YOU WILL LEARN`, any explanatory sections, `TRY THIS` last. A heading that is a question
  ends in `?`. `palette-fade.js` is the reference shape.
- Every comment line wraps at 90 columns (the column of the last character, indentation included). URLs and the
  `@description` line may overflow. Code lines keep Biome's 120.
- Inside the code, multi-line comments are runs of `//` lines, never `/* */` blocks.
- Standalone comments are sentences: capitalized, ending in a period. A trailing comment (after code on the same line)
  is only for a short, simple note: lowercase first letter unless it starts with an identifier, no final period, and the
  whole line within 90 columns - `return base; // original colors - no tint`.
- One blank line separates logical blocks: between class fields, between methods, between groups of related constants,
  before a comment that opens a new step inside a function, before a `return` that ends a longer body. Never two blank
  lines in a row, and none directly inside braces.

## Engine API in demos

Current signatures live in the engine: `packages/blit386/src/BLIT386.ts`, `packages/blit386/src/bt/`,
`packages/blit386/src/audio/`. Match the library's public names exactly - configure flags use grammatical `is*`, runtime
input uses `BT.isDown` / `BT.isPressed` / `BT.isKeyDown`. Prefer the built-ins over re-deriving them:
`Color32#luminance` over inline luma weights, `Color32#multiply` over a hand-rolled tint, `palette.applyHUD(startSlot?)`
over six `palette.set()` calls, `SpriteSheet.loadColorsIntoPalette` before `indexize`, and
`palette.fillBlock(start, source, transform)` over a manual `for` loop of `palette.set()` calls. Zero-argument `BT`
values are getters, not functions (`BT.displaySize.x`, not `BT.displaySize()`); see
`packages/blit386/.claude/rules/bt-api-getters.md`.

Two engine behaviors that bite in demos:

**Keyboard edges clear per update tick.** Read `BT.isKeyPressed`, `BT.isKeyReleased`, `BT.inputString`, and the
keyboard-mapped half of `BT.isPressed` / `BT.isReleased` (players 0/1) from `update()`, never `render()`. They clear
once per fixed-update tick, which always runs before that frame's `render()`, so reading an edge from `render()`
intermittently drops presses under rapid input. `BT.isKeyDown` / `BT.isDown` are held state and safe from either.

**Audio unlock is asymmetric.** Browsers refuse sound until a user gesture; `BT.init()` installs one-shot `pointerdown`
/ `keydown` / `touchstart` listeners and `BT.isAudioUnlocked` flips true on the first. Before unlock, `BT.soundPlay()`
is dropped (inert `SoundRef`, no voice) while `BT.musicPlay()` is remembered and starts the instant the context unlocks.
Loading and synthesizing clips work fine while locked. So every audio demo shows a "click or press a key to enable
sound" prompt gated on `BT.isAudioUnlocked` - `ui.audioUnlockHint()` as a row inside a group, or
`ui.statusLine(y, unlockedText)` as one centered line - and never assumes a first-frame SFX was heard. The gesture that
unlocks audio can also be a button press, and that same tick still sees `BT.isAudioUnlocked === false`: defer the sound
until the flag flips (audio-basics' pad and pitch buttons) rather than playing it into the void. There is no
`BT.audioUnlock()` and no `BT.soundLoad()`.

## Shared UI kit

All demo UI - panels, labels, captions, tooltips, key-value rows, checkboxes, pips, buttons, sliders, meters, the touch
D-pad, swipes, tap zones - comes from the immediate-mode kit in `src/shared/ui.js`. Read that file for the current
widget list and options. Never hand-roll panels, buttons, or HUD text colors in a demo. Of the 56 demos, 50 import it;
the intentional exceptions are `flurry`, `hello-world`, `hypercube`, `logo-lowres`, `pattern-fill` (a bare-bones starter
plus four immersive/showcase pieces, none with a demo HUD) and `duck-pool` (its one label is an HTML element over the
canvas, which is the lesson). Beside the kit, `src/shared/` holds `key-names.js` (`keyLabel(code)` for on-screen key
names), `canvas-sprites.js` (offscreen-canvas sprite art), `crt-glitch.js` (the shared TV-fault constants and glitch
state machine, the PipBoy CRT stack, and `isMotionEffect()` / `applyCrtChain()` for CRT demos that honor reduced
motion), `resize-band.js` (the drag-handle band for responsive-display demos), `post-process-backend.js`, and
`neon-patrol-city.js` plus `neon-patrol-audio.js` (the background and the sound of `neon-patrol-hdr`, which are not its
lesson).

The invariants below are covered by `node:test` unit tests in `src/shared/__tests__/` (slot allocation and collisions,
the draw-command pool's allocates-nothing-per-frame claim, layout anchor math, widget value mapping, gesture and D-pad
edge semantics) - see the `/test demos` skill for the full file-by-file breakdown. `_partials/demo-shell.js` and
individual demo files under `src/<topic>.js` are not part of that coverage.

- `applyTheme(this.palette)` in `init()`, before `BT.paletteSet()` - installs the 12 shared UI colors (slots 240-251 by
  default; pass a `startSlot` if that range collides) and builds the nine-slices the panels, buttons, meters, and
  tooltips draw with
- `ui.tick()` as the first line of `update()` whenever the demo uses `{ key }` bindings, gestures, or the D-pad. This is
  what makes keyboard bindings edge-safe - never read `BT.isKeyPressed` in `render()` yourself
- `ui.begin(anchor)` / widgets / `ui.end()` in `render()`. Widget identity is the label; pass `{ id }` for duplicates.
  The kit allocates nothing per frame beyond one `BT.displaySize` copy (it reads pointers through `BT.pointerPosTo`), so
  calling it at 60 FPS is fine
- Kit panels, buttons, and meters are nine-slice sprites, and the engine draws every primitive (`BT.drawRectFill`,
  `BT.drawRect`, ...) before every sprite. Artwork a demo draws inside a `ui.panel()` (the space a `ui.spacer()`
  reserves) must use `ui.drawRectFill` / `ui.drawRect` - the same arguments, drawn as sprites so they land on top. A
  plain `BT.drawRectFill` there is hidden under the panel. `ui.fillRect(x, y, width, height, slot)` is the same fill
  without a `Rect2i` of the demo's own, and `PANEL_CONTENT_TOP`, `PANEL_BOTTOM`, `PANEL_TEXT_INSET`, and
  `PANEL_CONTENT_INSET` from `ui.js` say where a titled panel's content starts and ends - import them instead of
  re-typing 22, 11, 10, and 9. A full-width row is `PANEL_CONTENT_SHRINK` (20) narrower than its panel
- `ui-core.js` (layout and flush, extending the pointer and hit-test state in `ui-input.js`) carries a `debug` overlay
  (the `uidebug` variant) and a `snapshot()` for the /shots page; both are off by default so the allocates-nothing rule
  holds. `ui-lint.js` is pure and tested (rules `overlap`, `out-of-display`, `margin`). `ui.js` publishes the context on
  `globalThis.__blitDemoUi` for that page only. Text is not part of `snapshot()` (its tests pin the layout-only shape):
  `ui-core.js` tags its own `BT.systemPrint` calls as `kit` for `drawn-text.js`, and `_shots/capture.js` attaches that
  readout as `snapshot.text`. The page takes `snapshot()` before `captureFrame` on purpose - the capture's extra render
  would double the recorded groups - so do not "fix" that order
- `configure()` runs before `init()`, so overlay styles needing theme colors use `THEME_OVERLAY_STYLE` (and
  `THEME_OVERLAY_AUDIO_METER_STYLE` for the audio meters) from `ui.js` on the default theme, `defaultThemeSlot(key)` for
  any one theme color on the default theme, literal slot numbers with a comment on a custom `startSlot`, or dedicated
  scene slots
- Every demo must be usable on touch: key-triggered actions get a `ui.button` with a `{ key }` binding, directional
  input gets `ui.dpadWidget()` + `ui.swipe()`, and hardware-showcase demos (`keyboard-input`, `gamepad-input`,
  `keyboard-diagnostic`) show a warm "needs a keyboard/gamepad" label when `ui.hasTouch()` is true. One deliberate
  exception: `raycasting` has no panel, so its C (CRT on/off) and R (back to start) shortcuts are keyboard-only - touch
  players still walk with the D-pad and swipes. Do not add buttons back to it
- Post-process demos import `isAvailable()` and `SOFTWARE_FALLBACK_LINES` from `src/shared/post-process-backend.js`, set
  `this.effectsAvailable = isAvailable()` after `init()` (it checks `BT.activeBackend`, not `requestedBackend`), and
  show the note when effects are skipped - one `ui.label()` per line, since the one-line `SOFTWARE_FALLBACK_NOTE` is 330
  pixels wide and kit labels do not wrap

## Hot Reload

`pnpm run dev` / `dev:watch` wire the `blit386/vite` plugin alongside the `virtual-demos` watcher. Editing a demo's own
`src/<slug>.js` no longer full-reloads the page. What happens depends on what you changed:

| Change | Result |
| --- | --- |
| Method body (`render()`, `update()`, …) | Class prototype swapped in place; state kept, `init()` not re-run |
| `init()`, constructor, class field | Instance re-created and `init()` re-run while the old one keeps driving the loop, then swapped on success; `onHotReload(oldSnapshot)` fires if defined |
| `configure()` hardware settings | Full page reload - these are baked into the renderer/audio graph at init |
| Asset in `public/sprites`, `public/audio`, `public/fonts` | Loaded `SpriteSheet` / `AudioClip` / `BitmapFont` replaced in place, no reload |

Still always full-reloads: `_partials/*` edits, a `blit386` dist rebuild (a changed engine bundle invalidates
everything), and adding or removing a `src/<slug>.js` file.

A module-level constant that `init()` also reads to build a cached instance field (not just one a method reads fresh
each tick) does not get the "Method body" row's live-edit treatment - see the caveat in
[the engine's hot-reload guide](../blit386/docs/guide-hot-reload.md#tier-1-method-only-change).

Editing `src/shared/*.js` hot-swaps through Vite's own module graph rather than the engine's swap. That re-evaluates
module-scope state: `ui.js`'s singleton `UiContext` is replaced, and `ui-dpad.js` / `ui-gestures.js` reset their D-pad
and swipe state. So the D-pad can briefly hide, an in-flight swipe or keypress can drop, and `ui.hasTouch()` can revert
to `false` until the next touch - all self-healing within a frame or two. No `addEventListener` runs at module scope in
those files, so a shared-UI edit never double-registers a listener. The one exception is `resize-band.js`: its handles
are built once and kept across a demo's hot reload, so the file accepts its own update with a full page reload
(`import.meta.hot.accept(() => window.location.reload())`).

Known gap: under `?backend=software`, any `src/<slug>.js` edit currently full-reloads, even a pure `render()`-body
change that hot-swaps cleanly under `webgpu`. That is a tier-detection parity gap in the engine's `src/hot/` runtime,
not in this package's wiring - tracked against the engine. There is no automated coverage for hot reload; the
`/test demos` skill carries the manual check script to run after touching the wiring.

Editing engine source under `packages/blit386/src/` (anything feeding the browser bundle, `dist/blit386.js`) rebuilds
automatically under `dev:watch` and full-reloads this page - no restart needed. Only the JS bundle rebuilds:
`dist/blit386.d.ts` stays at whatever the one-shot build that `dev:watch` starts with produced, since watch builds skip
declaration emit (BT-426).

If you change the engine's `blit386/vite` plugin itself (`packages/blit386/src/vite/**`, the Node-targeted
`dist/vite.js` bundle), `dev:watch` does not watch it: `packages/demos/vite.config.js` loads that plugin once at its own
server startup, so a rebuilt `dist/vite.js` is not picked up by a running server regardless. Run a one-shot
`pnpm run build` in `packages/blit386`, then restart `pnpm run dev` here.

## File Organization

Section order: header comment (the `/* ... */` block described under Comment format: title, `@description`,
prerequisites, hosted links, optional `@pageTitle`) → imports → `@typedef` lines → configuration constants → module
state → helper functions → the `Demo` class → `bootstrap(Demo);` last. Class member order: instance fields →
`configure()` → `init()` → `update()` → `render()` → helpers. Region markers (`// #region`) are banned in demo content
(`src/*.js`) - `scripts/*.mjs` may use them, matching `encode-video.mjs`'s convention. Full detail:
`.claude/rules/file-structure.md`.

File length: the 800-line cap applies to demos, with two recorded exceptions - `game-scene.js` (the capstone) and
`sprite-effects.js` (palette offsets plus the Tesla Orava CRT stack). The live source panel and the blit386.dev mirror
page both show only `src/<slug>.js`, and the code a split would move out (the day/night palette lighting, the CRT stack
and its fault state machine) is what their headers promise to teach, so a helper module would hide the lesson. Do not
cut sections to reach 800 either (BT-807, PR #983). Any other demo over 800 lines is still a finding.

## Commands, formatting, git

Scripts are `pnpm run <script>` from this package's directory (or `pnpm --filter blit386-demos run <script>` from the
repo root); `package.json` is the list and `pnpm run preflight` is the gating set. Test, lint, and git-diff shell
commands are rewritten by `rtk hook claude`; search and read tools are not - use the native Read/Grep.

| Script | What it does |
| --- | --- |
| `dev`, `dev:watch` | Vite dev server at `http://localhost:5173` - it never opens a browser; `dev:watch` also rebuilds the engine's browser bundle on change. Both build the engine first if `packages/blit386/dist` is missing |
| `build`, `preview` | Production build to `dist/` (flattened slugs, `_redirects`, `sitemap.xml`, `robots.txt`, `index.html`, `shots.html`) and a static server for it on port 4173 |
| `test` | `node --test` over the `__tests__/` directories of `scripts/`, `plugins/`, `src/shared/`, and `_shots/` |
| `check:demo-registry` | Disk vs `DEMO_ORDER`, vintage map, reserved slugs, header tags, the README `## Demos` list, and OG cards |
| `check:demo-comment-links` | Dead `Prerequisites:` / `Guides:` / `Reference:` links in demo headers |
| `capture:shots` | The committed `/shots` PNGs and `public/shots/manifest.json`, driven through the running dev server: `--all`, `--changed`, `--demos a,b`, `--variants`, `--check-stable` (capture twice, fail on any differing tile), `--dry-run`, `--base-url` |
| `capture:og` | `public/social/og-<slug>.png` from a `preview` build: `<slug>` or `--all`, `--force`, `--base-url`, `--scale-mode`. Needs Google Chrome and `ffmpeg` |
| `capture:og-default` | `public/social/og-default.png`, the collage card of the site index and the fallback, from a running `dev` or `preview` server. Needs Google Chrome |
| `capture:demo` | A native-resolution video clip of one demo's canvas for the blog (Chrome and `ffmpeg`) |
| `preflight` | `lint`, `test`, `spellcheck`, `knip`, then both `check:*` - the pre-push gate |
| `security:audit`, `security:mcp-preflight` | `pnpm audit` at moderate level and the engine's MCP scanner preflight |

The capture scripts accept a leading `--` and ignore it (`PNPM_ARG_SEPARATOR`), so `pnpm run capture:og -- basics` and
`pnpm run capture:shots -- --all` both forward cleanly.

Skills that know this package: `/demos-new` (scaffold a demo), `/demos-shots` (capture and review), and the
package-argument skills `/test demos`, `/review demos`, `/preflight demos`, `/format demos`, `/spellcheck demos`,
`/pr demos`, `/deep-review demos`, `/security-run demos`.

Every page reads a few URL parameters; nothing else is runtime-configurable:

| Parameter | Effect |
| --- | --- |
| `?embed` | Canvas only - no banner, no source panel, no footer. The form external iframes use: `https://demos.blit386.dev/<slug>?embed` |
| `?embed&source` | Keeps the Twoslash source panel and the page footer under the canvas; what the shell's own iframe loads |
| `?embed&capture` | Also loads `_partials/capture-expose.js`, putting the engine on `window.BT` so `/shots` and `capture:og` can drive `BT.renderAt` / `BT.captureFrame`, and publishing `window.__blitDrawnText.read()`, the strings the last frame drew (kit, `BT.systemPrint`, overlay rows) with display positions. A frame that prints no `BT.systemPrint` text leaves the previous frame's list readable, so a vanished label can still read back - see `src/shared/drawn-text.js` and the `/test demos` skill |
| `?seed=N` | Pins `BT.random` (engine `SeedUrlParam`); every capture uses `seed=1`, which is why the same pose gives the same pixels on every machine |
| `?backend=software` | Forces the Canvas 2D renderer |
| `?nosplash` | Skips the release-build splash |
| `?baseline=<url>` | `/shots` only: diff the committed captures against another manifest (same-origin or http(s)) |

Biome owns JS/JSON/CSS, Prettier owns Markdown/YAML: 4-space indent (2 for JSON/YAML/Markdown), 120 columns, single
quotes, semicolons, trailing commas. Markdown tables are compact by design via the shared root
`scripts/prettier-plugin-compact-tables.mjs` - never hand-align one.

Commit scopes (convention only - prefer one already in this package's history): `demos`, `ui`, `assets`, `docs`,
`skills`, `deps`. Husky runs lint-staged on pre-commit, commitlint on commit-msg, and `pnpm run preflight` on pre-push.

The build copies each virtual demo to `dist/<slug>.html` at the site root and generates `dist/_redirects` from
`VINTAGE_URLS`, so vintage numbered paths (`/001-basics` and `/001-basics.html`) 301 to the current extensionless slug
everywhere. The site index needs no rule: it is `dist/index.html`, the public demo sheet. Cloudflare Pages serves each
`dist/<slug>.html` at `/<slug>` and 308s `/<slug>.html` to it, which is why nothing should emit the extension.

`.github/workflows/deploy.yml` runs two jobs against this package: `deploy-demos` deploys to the `blit386-demos` Pages
project (`demos.blit386.dev`) on a release tag push (`x.y.z`, no `v` prefix, no prerelease suffix) or a manual
`workflow_dispatch`; `deploy-demos-next` deploys to the `blit386-demos-next` Pages project (`next.demos.blit386.dev`) on
every push to main, no path filter. The `-next` job sets `BLIT386_CHANNEL=next` on the build step, which
`plugins/sitemap.js` reads once into `IS_NEXT_CHANNEL` (Node context, at build time - no client-side env var involved);
`plugins/virtual-demos.js`, `plugins/channel-headers.js`, and the sitemap plugin use that constant to render the
unreleased-work banner and a `noindex` meta tag into every page, add `X-Robots-Tag: noindex` to the `/*` rule in
`dist/_headers` (never a second `/*` block - a second one left the next site serving no CSP), and write a disallow-all
`dist/robots.txt`. Production gets none of that - no banner, no noindex header, and `_headers` stays exactly what Vite's
`public/` copy produced. Production's `robots.txt` instead allows everything and points crawlers at `dist/sitemap.xml`,
which `plugins/sitemap.js` writes from the live demo registry (site root plus every demo's canonical extensionless URL,
skipped entirely on the `next` channel).
