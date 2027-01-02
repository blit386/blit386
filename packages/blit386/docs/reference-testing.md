# Testing

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/reference/testing, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

BLIT386 uses three primary testing tiers (unit, integration, visual) plus a benchmark tier for CPU performance
regression tracking, compared locally rather than in CI.

## Architecture

### Tier 1: Unit tests (Vitest, Node.js)

Pure logic with no GPU dependencies. Tests run in Node.js for maximum speed. The list below is illustrative - see
`src/**/*.test.ts` for the full set (~110 files).

- Vector2i - all arithmetic, distance, comparison, factory methods
- Rect2i - intersection, containment, computed properties
- Color32 - color math, conversions, blending
- Palette - construction, set/get, named aliases, serialization, GPU float layout, preset factories
- PaletteEffect - manager lifecycle, CycleEffect rotation, FadeEffect/FadeRangeEffect lerp, FlashEffect, paletteSwap
- Easing - boundary values, monotonicity, midpoint checks for all easing curves
- GameLoop - constructor validation, tick counter, `step()` and pending-frame cancellation
- IBTDemo - `defaultConfig()`, optional `configure()`, and the `testState()` hook contract
- Random, hash1i/2i/3i, and the noise classes - seeded determinism, `clone()` / `fork()`, `seedValue`
- SpriteOrientation, TileGrid, NineSlice, `Rect2i.fromTile` - flip/turn/scale math, tile-grid validation, and the
  nine-slice strip layout behind `BT.drawSprite` params, `BT.drawTile`, and `BT.drawNineSlice`

### Tier 2: Integration tests (Vitest, Node + GPU mocks)

Code that requires WebGPU objects or DOM APIs. Most tests run in Node with `src/__test__/webgpu-mock.ts` for GPU stubs
and `vi` for browser API stubs. Tests that need a full DOM (Bootstrap, BootstrapHelpers) opt into `happy-dom` via the
`// @vitest-environment happy-dom` directive. Inventory is illustrative - not exhaustive.

- AssetLoader - image caching and deduplication, `evict()`, and `loadingCount` (Node + vi stubs for `Image`)
- SpriteSheet - UV calculation, lazy texture creation, indexization, `loadIndexed()` convenience flow,
  `getIndexedPixels()` defensive-copy semantics, and `status`/`progress` load tracking (Node + GPU mocks)
- AudioClip - decode cache, deduplication, fallback URL lists, `loadingCount`, and hot-replace wiring (Node + Web Audio
  mocks)
- BitmapFont - glyph lookup, text measurement (Node + vi stubs)
- BootstrapHelpers - WebGPU support detection, canvas lookup (happy-dom)
- Bootstrap - full bootstrap lifecycle, including `?backend=software` WebGPU-skip path, double-`bootstrap()` guard
  (`Promise<boolean>`), and hot-swap delegation (happy-dom)
- HotRuntime / HotSwap - Vite HMR context registration, tier selection, asset hot-replace routing (Node)
- WakeLock / Orientation - acquire/release lifecycle, silent no-op fallbacks (Node + vi stubs)
- PointerInput - `touch-action` gating for scroll capture and palette-band override, a press carried across a frame that
  ran no `update()`, and an empty `pointerType` counting as the mouse (happy-dom)
- KeyboardInput and keyboardRuntimeMaps - `isAnyKey*` edges and repeat, the `'versus'` / `'single'` layouts, and
  `BT.inputMapReset()` (happy-dom; the runtime map tables in Node)
- GamepadInput - digital triggers (`BTN_L2` / `BTN_R2` at the 50% threshold), `isAnyButton*`, and edges and repeat on
  the fixed-update clock across render-only and multi-update frames (Node + vi stubs)
- clientToDisplayPos - the one conversion shared by pointer input and `BT.nativeScreenToDisplayPos` (Node)
- AudioManager - unlock state machine and the park/unpark pair a `renderAt` seek uses (happy-dom + Web Audio mocks)
- WebGPURenderer - frame lifecycle, camera, pipeline delegation (Node + GPU mocks)
- SoftwareRenderer - frame lifecycle, palette enforcement, camera offsets, indexed sprite blits, bitmap text,
  `captureFrame()` semantics, and unsupported-effects assertions (Node + 2D canvas mocks)
- PrimitivePipeline - vertex buffer math, line algorithm (Node + GPU mocks)
- SpritePipeline - texture batching, UV coordinates (Node + GPU mocks)
- WebGPUContext - initialization with mock adapter/device (Node + GPU mocks)
- BTAPI - singleton coordinator; lazy-loads `WebGPURenderer` after WebGPU init succeeds; includes software-mode init,
  `?backend=software` URL override, `BT.requestedBackend` vs. `BT.activeBackend` after WebGPU fallback, `captureFrame()`
  in software mode, `BT.loadingAssetsCount`, overlay render path, `BT.isReady` across init and re-init,
  `BT.testState()`, and `BT.renderAt` / `BT.resume` (from-start replay on a fresh instance, failed replay keeps the
  previous instance, per-update palette effect timing, audio parked during a seek) (Node + GPU mocks + 2D canvas mocks)
- BTAPI refresh rates - `src/core/BTAPI.refreshRate.test.ts` runs the real loop at 60, 120 and 144 Hz on the engine
  harness: pointer, wheel, keyboard and gamepad edges each reach exactly one `update()`, and delta and wheel totals
  match what was sent (Node + software backend; see [Refresh-rate tests](#refresh-rate-tests))
- Overlay - colocated tests under `src/overlay/*.test.ts`: label parsing, layout helpers, `layoutPlan` golden Y
  positions for 320×240 (including custom rows, palette grid variable bottom band, and timing chart scaffold cases),
  `PaletteView.computeGrid` width/size matrix, palette `hitTest` / `tooltip` helpers and `PaletteInteraction` state, a
  hovered-frame allocation check (`Overlay.alloc.test.ts`), `RenderPaletteUsage` mask helpers (`markIndexUsed`,
  `collectUsedIndices`), toggle hit-testing, and `updateAndRender` integration (Node). Pixels:
  `tests/visual/overlay.spec.ts` (Tier 3, below)
- FrameCapture - GPU readback, PNG conversion (Node + GPU mocks + browser stubs)
- consumer-doc-imports - `src/docs/consumer-doc-imports.test.ts` guards README/docs import paths against `BLIT386.ts`
  exports

### Tier 3: Visual regression (Playwright, Chromium)

Actual GPU rendering verified via screenshot comparison. Requires Chrome with WebGPU flags enabled.

Most specs cover both the default WebGPU backend and the `?backend=software` software backend, producing separate
baseline screenshots for each. `post-process.spec.ts` is WebGPU-only (software backend throws on effects). Fixtures
publish `window.__ACTIVE_BACKEND__` and the specs open them through `tests/visual/open-fixture.ts`; `render-at.spec.ts`
and `overlay.spec.ts`, which drive their own manual clock, read `BT.activeBackend` instead. Either way a WebGPU test
skips when the engine silently fell back to software, and a software test asserts `'software'`, so a fallback can no
longer pass a WebGPU baseline by accident.

- Primitives - pixel, line, and rectangle rendering (WebGPU + software)
- Sprites - palette-indexed sprite rendering, palette offsets, batching, plus the `sprites-oriented`,
  `sprites-stretched`, and `sprites-nineslice` fixtures for flips and quarter turns, scale and `Rect2i` stretch, and
  `BT.drawNineSlice`
- Render-at - no snapshots: under a manual `requestAnimationFrame` clock, the page that played to a tick and a fresh
  page that seeks to it with `BT.renderAt` must match byte for byte, on both backends
- HDR - no snapshots: under a mocked `(dynamic-range: high)` answer, palette slots with an intensity must match byte for
  byte. Without an HDR screen, screenshots of the page are compared with the same page without `isHDREnabled` and with
  the software backend; on one, `BT.captureFrame()` is compared with the software backend, and the WebGPU screenshot
  must differ from the software one, which proves the boost
- Camera - camera offset transforms applied to all geometry
- Fonts - placeholder text rendering at known positions
- Overlay - every overlay section at once (top bars, renderer diagnostics row, timing chart with tags, audio meter bars
  at normal, warning and clip levels, a custom `overlayRows` row, a scrolling palette band, the toggle hint and its
  hit-debug outline), run live under a manual `requestAnimationFrame` / `performance.now` clock with a stubbed
  `AnalyserNode` reporting fixed bus levels, so every reading matches on every run (WebGPU + software)
- Mixed - primitives and sprites combined with correct layering
- Post-process - baseline scene, pixel/display-tier effects, CRT preset stacks, upscale filters

#### What runs in CI

Only the backend-parity tests - the ones named "identically on WebGPU and software", which render a fixture on both
backends and compare the results byte for byte, with no stored baseline. The `visual-parity` job in
`.github/workflows/ci.yml` runs them (`pnpm run test:visual:parity`, with retries off since the comparison is exact) on
every PR and push to `main` that touches `src/`, `tests/visual/`, `playwright.config.ts`, `package.json`, or the shared
CI and workspace files (`.github/`, the lockfile, and the rest of the `shared` filter). GitHub-hosted runners have no
GPU, so the job sets `VISUAL_SWIFTSHADER=1` (adds Chrome's SwiftShader WebGPU adapter flags in `playwright.config.ts`)
and `VISUAL_REQUIRE_WEBGPU=1` (makes `openFixture` throw instead of letting a WebGPU test skip, and log the adapter as
`WebGPU active: adapter ...`). The baseline-screenshot specs never run in CI: their PNGs are machine-specific, so run
`pnpm run test:visual` locally before merging a renderer change. Set the same two variables locally to reproduce the CI
run.

#### Single-file CDN smoke test

`pnpm run test:single-file` (`scripts/smoke-single-file.mjs`) boots the built `dist/blit386.js` from a plain HTML page
in headless Chrome, with no bundler, the way [One HTML File, No Install](guide-single-file.md) loads it from jsDelivr.
The page and the engine are served from disk through Playwright request routing, every other request fails the test, and
the software backend is forced so no GPU is needed. It fails when a build change adds a bare import or splits out a
chunk. Run it after `pnpm run build`; the `build-engine` job in `.github/workflows/ci.yml` runs it right after the
build.

### Tier 4: CPU benchmarks (Vitest bench)

Hot-path performance checks for methods and allocation patterns. Benchmarks run locally only - compare a feature branch
against a `main` baseline with `pnpm run bench:compare`; see [Performance Testing](performance-testing.md). Extra flags
go after `--` (`pnpm run bench:compare -- --threshold 10`); the separator itself is ignored.

## Declaration tooling checks

Public types are rolled up during `pnpm run build` via `vite-plugin-dts` and API Extractor. The workspace pins
TypeScript to the same version API Extractor bundles (see [Developer Experience](developer-experience-guide.md)).

- `pnpm run test:declarations` - Node test runner for `scripts/check-declaration-tooling.mjs` (drift patterns, required
  `BT` getters in rolled-up `.d.ts`, forgotten exports, and alignment log parsing). Included in `pnpm run preflight`.
- CI - after `pnpm run build`, `node scripts/check-declaration-tooling.mjs build.log` runs in the
  `.github/workflows/ci.yml` `build-library` and `bundle-size` jobs to fail on drift warnings, version mismatch, and
  forgotten exports: a type the rolled-up `.d.ts` declares (because a public signature uses it) but does not export.
  Only the inheritance-only base classes in `INTERNAL_BASE_CLASSES` may stay unexported.
- Manual - `pnpm run build 2>&1 | tee build.log && node scripts/check-declaration-tooling.mjs build.log`

## Commands

```bash
pnpm run test                   # Run all unit tests (alias for test:unit)
pnpm run test:unit              # Run all unit tests
pnpm run test:unit:watch        # Watch mode for development
pnpm run test:unit:coverage     # Coverage report (80% minimum threshold)
pnpm run test:declarations      # Declaration tooling log checker (Node test)
pnpm run test:visual            # Playwright visual regression (requires Chrome)
pnpm run test:visual:parity     # Only the baseline-free WebGPU-vs-software parity tests (what CI runs)
pnpm run test:visual:update     # Update visual test baselines
pnpm run test:visual:coverage   # Visual tests with Istanbul coverage report
pnpm run bench                  # Run CPU benchmarks (Vitest bench)
pnpm run bench:json             # Run CPU benchmarks and write benchmark-results.json
pnpm run bench:baseline         # Run CPU benchmarks and write benchmark-baseline.json
pnpm run bench:compare          # Compare benchmark-results.json against benchmark-baseline.json
```

## Test file location

Tests are colocated next to their source files:

```text
src/utils/Vector2i.ts       - Source
src/utils/Vector2i.test.ts  - Test
```

Visual regression tests live in a separate directory:

```text
tests/visual/
  fixtures/             - HTML pages and Vite config
  __snapshots__/        - Git-tracked reference screenshots
  coverage-fixture.ts   - Playwright fixture for Istanbul coverage
  open-fixture.ts       - Opens a fixture and reports the backend that actually rendered
  primitives.spec.ts    - Primitive rendering visual test
  sprites.spec.ts       - Sprite rendering visual test
  camera.spec.ts        - Camera transform visual test
  fonts.spec.ts         - Text rendering visual test
  overlay.spec.ts       - Engine overlay visual test under a manual clock
  mixed.spec.ts         - Combined rendering visual test
  post-process.spec.ts  - Post-process effect chain visual test
  render-at.spec.ts     - Live loop vs. BT.renderAt seek, byte-for-byte
  hdr.spec.ts           - Boosted palette slots on WebGPU vs. software and the standard canvas, byte-for-byte
```

## Writing a new test

```ts twoslash
// @filename: MyClass.ts
export declare class MyClass {
  myMethod(): number;
}
// @filename: MyClass.test.ts
declare const expected: number;
// ---cut---
import { describe, expect, it } from 'vitest';

import { MyClass } from './MyClass';

describe('MyClass', () => {
  describe('myMethod', () => {
    it('should do something', () => {
      const instance = new MyClass();
      expect(instance.myMethod()).toBe(expected);
    });
  });
});
```

Conventions:

- Use `describe`/`it` (not `test`)
- Follow source code style (4-space indent, single quotes, semicolons)
- No emoji in test descriptions
- No JSDoc required in test files

## Palette testing patterns

Use these patterns when adding or reviewing palette-related features:

- Slot-zero invariants: assert slot `0` remains transparent and draw paths treat it as discarded/clear.
- Preset correctness: verify preset factories (`Palette.vga`, `cga`, `c64`, `gameboy`, `pico8`, `nes`) and
  `palette.applyHUD()` produce expected hex values at known slots.
- Effect determinism: for `paletteCycle`, `paletteFade`, `paletteFadeRange`, `paletteFlash`, and `paletteSwap`, assert
  both mid-effect and completion states under fixed timestep progression.
- Dirty flag contract: assert `set()` / `copyFrom()` / effect updates mark palettes dirty and renderer upload paths
  clear the flag after upload.
- Offset rendering behavior: add visual assertions that `BT.drawSprite(..., paletteOffset)` remaps the same indexed
  sprite data to different slot ranges without duplicating textures.
- Layout-swap safety: after swapping to a different index layout, assert `BT.spritesRefresh()` re-indexes tracked sheets
  and catches missing-color cases.

## WebGPU mock usage

For tests that need GPU objects, import from the mock factory:

```ts twoslash
// @filename: __test__/webgpu-mock.ts
export declare function createMockGPUDevice(): GPUDevice;
export declare function createMockGPUTexture(width: number, height: number): GPUTexture;
// @filename: render/SpritePipeline.test.ts
// ---cut---
import { createMockGPUDevice, createMockGPUTexture } from '../__test__/webgpu-mock';

const device = createMockGPUDevice();
const texture = createMockGPUTexture(256, 256);
```

Available mocks:

- `createMockGPUDevice()` - returns a stub GPUDevice
- `createMockGPUTexture(width, height)` - returns a stub GPUTexture
- `createMockGPUCanvasContext()` - returns a stub GPUCanvasContext
- `createMockRenderPassEncoder()` - returns a stub GPURenderPassEncoder
- `createMockPaletteBuffer()` - returns a 4096-byte stub GPUBuffer for palette uniform tests
- `installMockNavigatorGPU()` / `uninstallMockNavigatorGPU()` - install/remove global navigator.gpu

For software-renderer tests that need a Canvas 2D context, use the `makeMock2DCanvas()` helper exported from
`src/__test__/btapiFixtures.ts`. It returns an `HTMLCanvasElement` stub whose `getContext('2d')` yields a minimal
`CanvasRenderingContext2D` mock (with `createImageData`, `putImageData`, `drawImage`, and `toBlob` stubs).

`src/__test__/setup.ts` also installs a global `OffscreenCanvas` stub in Node.js (returns zero-filled pixel data from
`getImageData`). This is needed by `SpriteSheet.indexize()` tests that run outside a browser environment.

## Refresh-rate tests

A display faster than `targetFPS` renders frames that run no `update()`, and a slow frame runs several. Input bugs that
only show up there (BT-696, BT-683) used to need a hand check on a real 120 Hz display. Any change to input or to the
game loop gets a refresh-rate test instead.

`src/__test__/engineHarness.ts` boots the real `BTAPI` on the software backend with a fake canvas and owns the
`requestAnimationFrame` clock. Input is dispatched onto the canvas between frames, so every engine listener sees it the
way a browser would deliver it. The harness is test-only: it is not exported from `BLIT386.ts`, never reaches `dist`,
and sits outside coverage.

```ts twoslash
// @filename: __test__/engineHarness.ts
export declare function startEngine<T>(options: { read: () => T }): Promise<{
  updates: T[];
  renders: T[];
  frame(ms: number): number;
  runAt(hz: number, frames: number, beforeFrame?: (index: number) => void): number;
  pointer(type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', fields?: { buttons?: number }): void;
  dispose(): void;
}>;
// @filename: BLIT386.ts
export declare const BT: { BTN_POINTER_A: number; isReleased(mask: number): boolean };
// @filename: core/Example.test.ts
// ---cut---
import { afterEach, expect, it } from 'vitest';

import { startEngine } from '../__test__/engineHarness';
import { BT } from '../BLIT386';

let dispose = (): void => undefined;

afterEach(() => dispose());

it('a release reaches update() at 120 Hz', async () => {
  const harness = await startEngine({ read: () => BT.isReleased(BT.BTN_POINTER_A) });
  dispose = harness.dispose;

  harness.pointer('pointerdown', { buttons: 1 });
  harness.runAt(120, 3);
  harness.pointer('pointerup');
  harness.runAt(120, 3);

  expect(harness.updates.filter(Boolean)).toHaveLength(1);
});
```

What the harness gives you:

- `startEngine({ read, configure? })` - boots the engine (no splash, no overlay, 160×120, `targetFPS: 60`; `configure`
  overrides merge on top) and runs the loop's two warm-up frames
- `updates` / `renders` - one `read()` result per `update()` and per `render()`
- `frame(ms)` - advances the clock by `ms`, runs one frame, returns how many updates it ran; a long frame or jitter is
  just a different `ms`
- `runAt(hz, frames, beforeFrame?)` - runs frames at a fixed refresh rate, calling `beforeFrame(index)` before each
- `pointer(type, fields?)`, `wheel(deltaY)`, `key(type, code)` - dispatch on the canvas; the canvas rect matches the
  display 1:1, so `clientX` is the display x
- `pad(player, pressed)` - plugs in a standard-mapping pad with those button indices held (`null` unplugs it); the
  engine polls once per rendered frame
- `startEngine({ ..., parent: { width, height } })` - gives the canvas a parent of that CSS size for responsive display
  tests: drops the default `displaySize`, stubs `ResizeObserver` and `getComputedStyle`, and makes the canvas rect
  follow the CSS size the engine sets; `resizeParent(width, height)` then resizes it and notifies the observers
- `dispose()` - stops the loop, resets the `BTAPI` singleton, and removes every stub; call it in `afterEach`

<Callout type="warn">

Keep at least one update between a press and its release. A down and up that both land between the same two updates are
lost today - that is BT-703, not something a refresh-rate test should paper over. Holding each state for
`Math.ceil(hz / 60) + 1` frames is always enough.

</Callout>

To check that a new test can fail, break the code it guards: moving `this.engine.pointer?.endUpdate()` out of
`FrameLoop#update` in `src/core/engine/FrameLoop.ts` turns the 120 Hz and 144 Hz pointer tests red while 60 Hz stays
green.

## Coverage

Minimum thresholds enforced in `vitest.config.ts`:

- Statements: 80%
- Branches: 80%
- Functions: 80%
- Lines: 80%

Run `pnpm run test:unit:coverage` to check. Coverage reports are generated in `coverage/`.

### Visual Test Coverage

Visual test coverage uses Istanbul instrumentation via `vite-plugin-istanbul`. It is separate from unit test coverage
(different provider: Istanbul vs. V8) and generates reports in `coverage-visual/`.

```bash
pnpm run test:visual:coverage  # Runs visual tests with instrumented code, then generates lcov report
```

Coverage is collected via a custom Playwright fixture (`tests/visual/coverage-fixture.ts`) that captures
`window.__coverage__` from each page after tests complete. The `VISUAL_COVERAGE=1` env var activates instrumentation.

## Visual test workflow

1. Create a fixture HTML page in `tests/visual/fixtures/`
2. Write a Playwright spec in `tests/visual/`
3. Run `pnpm run test:visual` to generate baseline screenshots
4. Screenshots are committed to `tests/visual/__snapshots__/`
5. After intentional rendering changes, run `pnpm run test:visual:update`

## IDE setup

Zed uses the Tasks system, and the repo root commits `.zed/tasks.json` with one task per package script worth running
from the editor (`blit386: test:unit`, `blit386: test:unit:watch`, `blit386: test:visual`, `blit386: bench`, and the
`preflight` / `typecheck` / `build` tasks for every package). Clone the repo and they appear in the task picker; add a
one-off entry for a single file with `"command": "pnpm", "args": ["exec", "vitest", "run", "$ZED_FILE"]` and
`"cwd": "$ZED_WORKTREE_ROOT/packages/blit386"`.

## CI integration

GitHub Actions runs unit tests, quality gates, and the baseline-free backend-parity subset of the visual tests. The
baseline screenshot suite is local-only (see below).

### `ci.yml` (`CI` workflow)

Triggers on push to `main` and on pull requests targeting `main` (`opened`, `synchronize`, `reopened` - labeling a PR
does not retrigger the workflow).

The pipeline is path-filtered. A `changes` job runs [`dorny/paths-filter`](https://github.com/dorny/paths-filter) first
and emits one boolean per package plus a `shared` flag for root configs, `.node-version`, and `.github/`; every package
job is gated on its own filter or on `shared`. A root `scripts/` file that a package script runs (`ensure-engine-built`,
`ensure-kit-built`, `build-lock`) sits in that package's filter, and the engine filter also covers the kit migration
registry that `api:deprecations:check` reads. So an engine-only pull request does not rebuild the demos, and a
website-only one touches neither. Two filters deliberately span packages: `demos` includes `packages/blit386/**` because
demos consumes the engine as `workspace:*`, and `website` includes `packages/blit386/docs/**` because the site build
regenerates its docs from there.

| Job | Gated on | What it runs |
| --- | --- | --- |
| `changes` | always | Path filters; emits the per-package booleans every job below reads |
| `quality-root` | always | `format:check`, `docs:links`, `agents:check`, `sync:cursor-commands:check`, `sync:maintainer-agents:check`, `audit:modules:check`, `bump:check`, `spellcheck:kit` (kit, scaffolder and `.claude/skills`), and `test:root` (every root `scripts/**/*.test.mjs` suite, the same script the pre-push root pass runs) - repo-wide, so they run once rather than per package |
| `security-audit` | always | `pnpm run security:audit`, `pnpm run security:audit:prod` (dependency policy gate), workspace-wide |
| `quality-engine` | engine | `lint`, `typecheck`, `spellcheck`, `knip`, `sync:doc-banners:check`, `api:since:check`, `api:history:check`, `api:deprecations:check`, `api:getters:check`, `jsdoc:links:check`, `system-font:check`, `splash-logo:check`, and the `scripts/` Node suites (`test:declarations`, `test:api-getters`, `test:jsdoc-links`, `test:api-deprecations`, `test:bench-compare`, `test:check-bench-coverage`, `test:bmfont`, `test:system-font`, `test:splash-logo`) |
| `visual-parity` | engine `src/`, `tests/visual/`, `playwright.config.ts`, `package.json`, or shared | `test:visual:parity` under SwiftShader WebGPU, retries off - only the baseline-free WebGPU-vs-software parity tests (see [What runs in CI](#what-runs-in-ci)) |
| `build-engine` | engine | `pnpm run build`, declaration tooling check, uploads `dist/` artifact |
| `bundle-size` | engine | Downloads the `build-engine` artifact, gzipped ESM size gate (98 KB) |
| `test-engine` | engine | `test:unit:coverage` with Codecov upload, `test:api-history`, `test:security-preflight` |
| `quality-demos` | demos | `lint`, `spellcheck`, `knip`, `check:demo-registry`, `check:demo-comment-links`, `test` |
| `build-demos` | demos | Builds the engine first (workspace dependency), then the demos bundle |
| `quality-website` | website | `typecheck`, `spellcheck`, `test`, `knip`, `check:well-known-schemas` (typecheck and test first, in the foreground, since both regenerate the docs mirror; no `lint`: the package's `lint` is `biome check .`, which `quality-root`'s repo-wide `format:check` already covers) |
| `build-website` | website | `pnpm run build` (sets `CLOUDFLARE=1`, so Twoslash runs), then `check:deploy-size` and `check:well-known-urls` |
| `quality-kit` / `build-test-kit` | kit | `typecheck`, `knip`; then build and `node --test` |
| `quality-scaffolder` / `build-test-scaffolder` | scaffolder | `typecheck`, `knip`; then build kit, build scaffolder, run its tests |

Jobs needing full git history ask the shared setup action for it: `quality-engine` and `test-engine` take
`fetch-depth: 0` plus `fetch-tags: true` (the API-history generator resolves each release date with `git log -1 <tag>`,
which needs the tags and the commits they point at), and `quality-website` and `build-website` take `fetch-depth: 0`
because the docs mirror dates each page with `git log --follow` and refuses to run in a shallow clone.

The website's docs mirror is not committed (BT-752): `typecheck`, `test`, and `build` regenerate it from
`packages/blit386/docs/` and `packages/kit/content/`, so there is no drift check - a stale mirror cannot exist.

The six workflow files are `ci.yml`, `pr-checks.yml`, `dco.yml`, `deploy.yml`, `mcp-governance-audit.yml` (the monthly
MCP governance scan from the [security runbook](security/security-runbook.md)), and `kit-docs-drift.yml` (advisory drift
between `_api-history.json` and the kit docs, reported in a GitHub issue, never a status check); CodeQL runs from
GitHub's default setup rather than a checked-in workflow. On pull requests, `pr-checks.yml` complements `ci.yml` with
Conventional Commits validation only; every other gate - knip, bundle size, doc links, agent-config drift - runs inside
`ci.yml`.

### `pr-checks.yml` (`PR Checks` workflow)

Runs only on pull requests to `main`. Its single job validates commit messages; the quality, knip, bundle-size, and
doc-link gates all live in `ci.yml`. It does not run unit or visual tests.

| Job | What it runs |
| --- | --- |
| `commitlint` | Conventional Commits validation for PR commits |

### Visual regression baselines (not in CI)

<Callout type="warn" title="Baseline visual tests run locally only">

The full `pnpm run test:visual` suite, with its stored baseline screenshots, requires Chrome with WebGPU and is not
executed in GitHub Actions; only the baseline-free `visual-parity` job above runs there. That is intentional: Actions
minutes are a real cost for a solo project, so visual regression stays a manual gate. Run it locally before merging
renderer, palette, or post-process changes; use `pnpm run test:visual:update` when baselines change intentionally.
`pnpm run preflight` does not include visual tests.

Unit-level coverage of `src/render/effects` (enforced by a per-directory Vitest threshold at 80%) is the primary
automated protection for the post-process path. Baseline snapshots remain the pixel-correctness check, but CI gates only
on the backend-parity subset.

</Callout>

### Known quirks

- `// @vitest-environment happy-dom` - required at the top of test files that touch DOM APIs without GPU mocks.
- AssetLoader - tests stub `Image` with `vi`; do not rely on happy-dom data-URI `onload` behavior.
- `Vector2i -0` vs. `0` - use `result.x + 0` in assertions when sign is meaningless.
- `docs:links` scope - `scripts/check-markdown-links.mjs` enumerates git-tracked `*.md` / `*.mdx` via `git ls-files`
  (honors `.gitignore`), not only `docs/` and README. It runs fully offline over Markdown links, reference definitions,
  and `href="..."` attributes (the `<Card>` See also links): a relative target must be a tracked path with the same
  letter case (so build output and the gitignored docs mirror fail), every relative `#anchor` and `page.md#anchor` must
  name a heading on the target page (slugged the way blit386.dev and GitHub slug them), and BLIT386's own URLs must
  resolve locally - `blit386.dev/docs/...` and `/docs/...` against `_sitemap.json` and the hand-authored docs pages,
  other site routes against `packages/website/content/`, `demos.blit386.dev/<slug>` against `DEMO_ORDER`, and
  `github.com/blit386/blit386/(blob|tree)/main/<path>` against tracked paths. A root-relative `/route` Markdown link is
  only allowed under `packages/website/content/` (on GitHub it points at the repository root); a `<Card href>` may use
  one anywhere, since Cards render only on the site. Third-party URLs are never fetched.

## See also

<Cards>
  <Card title="API: Palette" href="/docs/api/palette">Palette APIs and effect signatures.</Card>
  <Card title="Palette Guide" href="/docs/guides/palette">Palette-first workflow and refresh rules.</Card>
  <Card title="Palette Presets" href="/docs/guides/palette-presets">Exact built-in preset and HUD color values.</Card>
  <Card title="API: Assets" href="/docs/api/assets">Indexed sprite setup and palette offsets.</Card>
  <Card title="API: Core" href="/docs/api/core">Backend, overlay, bootstrap, and hot-reload tests.</Card>
  <Card title="Hot Reload Guide" href="/docs/guides/hot-reload">Hot-swap tiers and asset hot-replace coverage.</Card>
  <Card title="Overlay Guide" href="/docs/guides/overlay">Overlay integration test inventory.</Card>
  <Card title="Post-Process Effects" href="/docs/guides/post-process-effects">Visual regression for the effect chain.</Card>
  <Card title="Tooling" href="https://github.com/blit386/blit386/blob/main/packages/blit386/docs/tooling.md">Declaration tooling checks.</Card>
  <Card title="Performance Testing" href="/docs/performance/testing">CPU benchmarks (test tier 4).</Card>
  <Card title="Software Fallback Smoke Matrix" href="/docs/performance/smoke-matrix">Manual software backend matrix.</Card>
</Cards>
