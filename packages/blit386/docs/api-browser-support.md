# Browser Support

<!-- blit386.dev-banner:start -->

<!-- prettier-ignore -->
> [!TIP]
> You're reading the raw source on GitHub. The same page lives at https://blit386.dev/docs/api/browser-support, typeset like an
> actual docs site and easier on the eyes. Probably the nicer place to read it, but same
> words either way.

<!-- blit386.dev-banner:end -->

The WebGPU renderer is the default. When WebGPU is unavailable the engine falls back to the Canvas 2D software renderer
automatically; it also runs on browsers that do not expose WebGPU globals at all (for example Firefox on Linux without
Nightly). Use `BT.activeBackend` to read which backend actually started (`'webgpu'`, `'software'`, or `null` before
init).

If the WebGPU device is lost while the game runs (a GPU process crash, a driver reset, a laptop switching graphics
cards), the engine logs one console error saying the graphics card stopped responding. The game does not switch to the
software renderer or recover on its own; reload the page to start it again.

A canvas keeps the first kind of context it was given, so the software renderer cannot start on a canvas WebGPU already
used. A `BT.init()` restart with `backend: 'software'` on the same canvas resolves `false` and logs a console error that
says so; pick the backend before the first `BT.init()` (in `configure()` or with `?backend=software`) instead.

| Browser | Version | Status |
| --- | --- | --- |
| Chrome/Edge | 113+ | Enabled by default |
| Firefox | 141+ (Windows) | Enabled by default; 145+/147+ on macOS; Nightly on Linux; Android Nightly needs a WebGPU blocklist override, or it falls back to software |
| Safari | 26+ | Enabled by default; Safari 18-25 available via Feature Flags |

<Callout title="Point-in-time snapshot">

WebGPU rollout is still moving across browsers. Treat this matrix as a snapshot and re-check the vendor release notes
periodically.

</Callout>

Build toolchain: Node.js >= 22.18.0 (LTS) and an ESM bundler (Vite, webpack, esbuild, or similar) to load the published
package in the browser. On Vite, the [`blit386/vite`](guide-hot-reload.md#the-blit386vite-plugin) plugin enables hot
reload during development.

## HDR canvas

A game with [`isHDREnabled`](api-core.md#hdr-canvas) asks for an HDR canvas on WebGPU, then reads the canvas settings
back to check that the browser accepted it.

| Browser | Status |
| --- | --- |
| Chrome 131+ | Works. Older versions cannot report the canvas settings back, so they get the standard canvas |
| Safari 27.3 on macOS | Works, but the glow can start too dim. See the note below |
| Other browsers | Not tested |

A browser that refuses the HDR canvas gets the standard one, and the game shows its authored colors. So does the
software renderer, and so does any browser on a screen without HDR. `BT.isHDRActive` is `false` in all three cases, so
it cannot tell them apart. A refused canvas also logs a console warning that starts with
`[BT] HDR canvas not available`.

In Safari on macOS, the glow can be much weaker than in Chrome right after the page loads. Switching to another app and
back to Safari brings it to full strength. `BT.isHDRActive` is `true` the whole time, so a game cannot detect this. I
saw it on a Pro Display XDR and reported it as [WebKit bug 338200](https://bugs.webkit.org/show_bug.cgi?id=338200).

With an accepted HDR canvas on a screen without HDR, stacked
[display effects](guide-post-process-effects.md#effects-on-an-hdr-canvas) can look slightly different than without the
setting.

The browser also has to report an HDR screen, through the CSS media query `(dynamic-range: high)`. It does not report
how much brighter than white that screen can go, and the amount changes with the screen's brightness setting.

## Audio formats

`AudioClip.load()` (see [Loading](api-audio.md#loading)) decodes through the browser's native `decodeAudioData()`, so
codec support follows the browser, not BLIT386.

| Browser | MP3 | OGG (Vorbis) | WAV | WebM (Opus/Vorbis) |
| --- | --- | --- | --- | --- |
| Chrome/Edge | Yes | Yes | Yes | Yes |
| Firefox | Yes | Yes | Yes | Yes |
| Safari | Yes | No | Yes | No |

<Callout title="Point-in-time snapshot">

Codec support shifts with browser updates. Treat this matrix as a snapshot and re-check the vendor release notes
periodically. This is why `AudioClip.load()` accepts an ordered fallback list (for example `['theme.ogg', 'theme.mp3']`)
\- the engine tries each candidate in order until one decodes.

</Callout>

## Screen wake lock

Set `HardwareSettings.isWakeLockEnabled: true` in `configure()` to keep the screen from dimming or locking during active
gameplay via the [Screen Wake Lock API](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API). The engine
acquires the lock after a successful `init()` and re-acquires it automatically once the page returns to the foreground -
the platform releases the lock on its own while the page is hidden.

| Browser | Minimum version | Support |
| --- | --- | --- |
| Chrome/Edge | 84+ | Yes |
| Safari | 16.4+ | Yes |
| Firefox | 126+ | Yes |
| Android WebView | - | Yes |

<Callout title="Silent no-op fallback">

Coverage is broad enough to treat this as a standard feature. On a browser without the Wake Lock API, or when the
platform denies the request (for example a low-battery OS override), the engine logs a console warning and continues -
it never fails `init()` and there is no fallback behavior to configure.

</Callout>

## Screen orientation

Read the current orientation with `BT.screenOrientation` (a `screen.orientation.type` string, or `null` when the API is
unavailable). After `init()`, the engine listens for orientation changes and calls optional
`IBTDemo.onOrientationChange(type)`. Set `HardwareSettings.preferredOrientation` to `'landscape'` or `'portrait'` to
attempt `screen.orientation.lock()` after init; the default `'any'` skips the lock. See
[Screen orientation](api-core.md#screen-orientation) for the API surface and a usage example.

| Capability | Chrome/Edge | Safari | Firefox | Notes |
| --- | --- | --- | --- | --- |
| Detection (`type` + `change`) | Yes | Yes | Yes | All modern browsers |
| Lock (`screen.orientation.lock()`) | Android Yes | No (iOS) | Limited | Desktop often requires fullscreen or similar |

<Callout title="Silent no-op fallback">

Lock support is uneven - Chrome on Android and Samsung Internet typically allow it; iOS Safari does not. When locking is
unsupported or rejected, the engine continues without unlocking or failing `init()`. Detection and `onOrientationChange`
still work wherever `screen.orientation` exists.

</Callout>

## Safari render throttling (macOS Low Power Mode)

macOS Low Power Mode makes Safari/WebKit halve its `requestAnimationFrame` dispatch rate to about `30 Hz`, even on a
`120 Hz` display and even when the page's JavaScript is nowhere near the frame budget. WebKit first shipped this
throttle for iOS - see [WebKit bug 168837](https://bugs.webkit.org/show_bug.cgi?id=168837), "[iOS] Throttle
requestAnimationFrame to 30fps in low power mode" - and the same WebKit power-saving policy applies on macOS once Apple
added Low Power Mode there in macOS `12` (2021), where it is reproducible on Apple silicon laptops. It is not a web
standard, and a page cannot opt out of it. Chromium (Chrome/Edge) and Gecko (Firefox) do not tie their
`requestAnimationFrame` cadence to the OS power state this way; both keep dispatching at the display's native rate
regardless of Low Power Mode.

BLIT386's `render()` runs on `requestAnimationFrame`, so this halves the render rate while `update()` keeps advancing at
`targetFPS` through the fixed-timestep accumulator - see
[Multiple update() steps per render frame](api-game-loop.md#multiple-update-steps-per-render-frame). Game logic stays
correct; only the visible frame rate drops, and the overlay's frame-metrics row shows the resulting `x2` (or higher)
suffix on `update()`. Turning off Low Power Mode restores a clean `60 fps` ceiling on WebKit (capped by its own "prefer
page rendering updates near 60 fps" policy, not the display's full refresh rate).

## API history

<ApiAvailability page="api/browser-support" />

<PageChangelog page="api/browser-support" />

## See also

<Cards>
  <Card title="API: Core" href="/docs/api/core">Bootstrap, init, wake lock, screen orientation, requested vs. active backend.</Card>
  <Card title="API: Audio" href="/docs/api/audio">Autoplay-unlock gesture requirement, independent of backend.</Card>
  <Card title="Loading Audio Clips" href="/docs/api/audio#loading">AudioClip.load(), fallback lists, and progress reporting.</Card>
  <Card title="Hot Reload Guide" href="/docs/guides/hot-reload">blit386/vite plugin and dev-server hot swap.</Card>
  <Card title="Software Fallback Smoke Matrix" href="/docs/performance/smoke-matrix">Manual Canvas 2D fallback checklist.</Card>
  <Card title="Game Loop" href="/docs/api/game-loop">Fixed-timestep accumulator and the update() xN overlay suffix.</Card>
</Cards>
