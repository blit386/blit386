# Security headers (Cloudflare Pages)

Deployed demos are static assets on [demos.blit386.dev](https://demos.blit386.dev/): HTML, JS, sprite PNGs, `.btfont`
bitmap fonts, the Departure Mono web font (used by the navigation banner), Pragmata Pro for the demo source panel, and
`.wav` audio clips. HTTP response headers are defined in [`public/_headers`](../public/_headers), one `/*` rule for
every path (demo pages, `?embed` pages, the `/` sheet, `/shots`, assets) plus one `/examples/*` rule that swaps the CSP
for the homepage example games (see Example games below), and copied into `dist/` by Vite's `public/` copy at build
time. Nothing else sets a header: [`wrangler.jsonc`](../wrangler.jsonc) only names the Pages project and `dist/`,
`vite.config.js` has no header plugin, and the only build-time addition is
[`plugins/channel-headers.js`](../plugins/channel-headers.js), which adds `X-Robots-Tag: noindex` to the `/*` rule in
`dist/_headers` on the `next.demos.blit386.dev` channel (`BLIT386_CHANNEL=next`) and never in production. It edits that
rule rather than appending a second `/*` block: when the plugin did append one, `next.demos.blit386.dev` served the
`X-Robots-Tag` but no CSP and no Permissions-Policy. In production, `/shots` and `404.html` stay out of search results
through a `<meta name="robots" content="noindex">` tag, not a header; on the next channel they carry both the tag and
the header.

## Baseline

| Header | Value (summary) | Why |
| --- | --- | --- |
| `X-Content-Type-Options` | `nosniff` | Stops MIME-type sniffing on scripts and assets. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limits referrer leakage on cross-origin navigation while keeping same-origin context. |
| `Permissions-Policy` | Disables unused browser features | Reduces attack surface (camera, mic, geolocation, payment, USB, etc.). Demos do not use these APIs. |
| `Content-Security-Policy` | See below | Defense-in-depth for script, style, asset, and embedding policy. |

### Content-Security-Policy directives

| Directive | Policy | Compatibility note |
| --- | --- | --- |
| `default-src` | `'self'` | Fallback for unspecified fetch types. |
| `base-uri` | `'self'` | Blocks injected `<base>` tags. |
| `object-src` | `'none'` | No plugins (`<object>`, `<embed>`). |
| `script-src` | `'self' 'unsafe-inline' https://blit386.dev` | Vite emits same-origin ES module bundles ([`_partials/demo-shell.js`](../_partials/demo-shell.js), demo entries); `'unsafe-inline'` covers the first-paint shell/embed stamp and the embed-only demo `import()` snippet in [`_partials/layout.html`](../_partials/layout.html). Plausible loads through the docs site's proxy on `https://blit386.dev` (`/bt/demos.js`), because blocklists refuse `plausible.io` itself: [`_partials/demo-shell-analytics.js`](../_partials/demo-shell-analytics.js) injects its script on the shell document, on standalone `?embed` pages (docs-site and third-party iframes), and on the `/` sheet, and skips it inside the shell's own same-origin iframe so a view is counted once. |
| `style-src` | `'self' 'unsafe-inline'` | Required for inline `style=` attributes: the Shiki source panel colors every token through a `style="--shiki-light:...;--shiki-dark:..."` attribute ([`plugins/highlight-demo-source.js`](../plugins/highlight-demo-source.js)), and the next-channel banner (`CHANNEL_BANNER_HTML` in [`plugins/virtual-demos.js`](../plugins/virtual-demos.js)) is styled the same way. [`public/404.html`](../public/404.html) also carries a `<style>` block. [`_partials/layout.html`](../_partials/layout.html) has none. |
| `img-src` | `'self' data: blob:` | Sprites/fonts from same origin; `blob:` for frame capture / download ([image-output](../src/image-output.js)). |
| `font-src` | `'self' https://fonts.vancura.dev` | Same-origin bitmap fonts and Departure Mono under `/fonts/`; Pragmata Pro for the source panel is loaded from `fonts.vancura.dev` (see [`styles/demo-source.css`](../styles/demo-source.css)). |
| `connect-src` | `'self' https://blit386.dev` | `fetch` for PNG, `.btfont`, and `.wav` audio assets (the engine decodes audio through Web Audio, so audio loads are governed here, not by `media-src`); WebGPU init stays same-origin; Plausible analytics (`/bt/event` on `blit386.dev`). Also what the `/` sheet and `/shots` fetch (`public/shots/manifest.json` and PNGs, same origin). A cross-origin `?baseline=` URL on the deployed `/shots` page is blocked by this directive - that comparison works on the dev server only, which has no CSP. |
| `media-src` | `'none'` | Correct today, but read the note below before adding audio or video markup. |
| `worker-src` | `'none'` | No workers: neither the engine nor the demos, `_partials`, or `_shots` start a `Worker`, `SharedWorker`, or service worker. Allow `'self'` in the same change that adds one. |
| `child-src` / `frame-src` | `'self'` | Same-origin only: the persistent shell loads each demo in an iframe (`?embed&source`) so demo swaps can discard the engine instance (no teardown API). External nested frames stay blocked. |
| `form-action` | `'none'` | No form submissions. |
| `frame-ancestors` | `'self' https://vancura.dev https://*.framer.app https://blit386.dev https://next.blit386.dev http://localhost:*` | `'self'` is required so the persistent shell can iframe the same demo (`?embed` / `?embed&source`) and so `/shots` can drive demos in its own `?embed&capture` iframe. The same rule covers every `https://demos.blit386.dev/<slug>?embed` page, so this list is the complete embed allowlist - a new host that wants to iframe a demo is added here. Also allows embedding in the Framer site, vancura.dev articles, the Fumapress docs site ([blit386.dev](https://blit386.dev)) and its `next.blit386.dev` preview channel, and any local port for testing the docs site's `DemoEmbed` against production demos before a release. |
| `upgrade-insecure-requests` | (enabled) | Upgrades subresource requests to HTTPS on the production host. |

### Iframe permissions delegation

The shell's `#demo-frame` iframe in [`_partials/layout.html`](../_partials/layout.html) carries
`allow="clipboard-write"`, delegating the Clipboard API into the embedded demo so the F9 frame-copy shortcut can write
to the clipboard from inside the frame. This is separate from the CSP table above - `allow` on an iframe element
controls permissions-policy delegation into that frame, not what the top-level document may fetch or embed.

### `media-src 'none'` and the audio demos

The demos do play sound - see [audio-basics](../src/audio-basics.js), [music](../src/music.js),
[audio-buses](../src/audio-buses.js), [synth-toy](../src/synth-toy.js), and the `.wav` files under `public/audio/` - yet
`media-src` is still `'none'`, and that is not a contradiction.

`media-src` governs `<audio>` and `<video>` elements. The engine has neither: `AudioClip.load()` fetches the `.wav` file
and hands the bytes to Web Audio's `decodeAudioData()`, producing an in-memory buffer played through an `AudioContext`.
That request is a plain `fetch`, so it is governed by `connect-src 'self'`. Synthesized clips (`AudioClip.synth()`) do
not fetch anything at all.

The consequence for future work: the moment a demo (or the engine) introduces an `<audio>` / `<video>` element, or
routes an element through `createMediaElementSource()`, this CSP will silently block it and the demo will be mute with
only a console CSP violation to explain why. Change `media-src` to `'self'` in [`public/_headers`](../public/_headers)
in the same change, and update the table above.

### Example games (`/examples/*`)

The blit386.dev homepage band shows example games made by chat apps from the paste-a-prompt (design doc
`docs/homepage-research/homepage-design.md`, 4.2 and 5). Each is a single HTML file in `public/examples/`, served byte
for byte so "first try, unedited" stays true, and it imports the engine from `https://cdn.jsdelivr.net`, which the `/*`
policy does not allow. The `/examples/*` rule therefore detaches that policy with `! Content-Security-Policy` and sets
its own: the `/*` value with `https://cdn.jsdelivr.net` added to `script-src`. Detaching is the only way to loosen it -
Cloudflare joins two matching values into two policies, and the browser enforces both. The two CSP lines are kept in
step by hand; a change to the `/*` policy is copied into the `/examples/*` one. blit386.dev shows each game in an iframe
with `sandbox="allow-scripts allow-same-origin"`, the same as its demo embeds: the game keeps the demos.blit386.dev
origin, which is cross-origin to blit386.dev, so it cannot reach the host page. With an opaque origin the games never
rendered.

The origin `https://demos.blit386.dev` is one named constant on the website side (`DEMOS_ORIGIN` in
`packages/website/src/csp.ts`, which also feeds blit386.dev's `frame-src`); this doc cannot import it, so a host change
is edited in both places.

Next to each `<slug>.html` sits `<slug>.json` with the metadata the homepage's strip caption is built from; the website
reads and validates it at build time (`packages/website/src/data/home-examples.ts`). Adding or changing an example needs
a demos deploy and a website deploy, which the next release tag does. A manual `workflow_dispatch` run of `deploy.yml`
also does both, but it ships everything on `main` to production, unreleased work included. Check it locally with the
`wrangler pages dev` recipe below: `curl -sI http://127.0.0.1:8788/examples/<slug>` must show exactly one
`content-security-policy` line, the one with `https://cdn.jsdelivr.net`.

### Intentionally not in this pass

- `script-src` nonces / hashes - would require build-time CSP injection or moving all JS external (layout already
  external; not worth nonce plumbing for demos).
- `style-src` without `'unsafe-inline'` - would require moving the Shiki token colors from `style=` attributes to
  classes (Shiki's class-based output), the channel banner styles into `layout.css`, and the 404 page's `<style>` into a
  file.
- `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` - not required for WebGPU here; may affect third-party
  embed debugging.
- `X-Frame-Options` - superseded by `frame-ancestors`; avoid conflicting duplicate framing policy.

## Verification

### Build

```bash
cd packages/demos
pnpm run build
test -f dist/_headers
```

### Local preview (headers are not applied by Vite preview)

`vite preview` serves files but does not parse Cloudflare `_headers`. To exercise the real header rules locally
(Wrangler reads [`wrangler.jsonc`](../wrangler.jsonc) for the output dir, so `dist` below is optional; it is not a dev
dependency, hence `npx`):

```bash
pnpm run build
npx wrangler pages dev dist --port 8788
curl -sI 'http://127.0.0.1:8788/basics' | rg -i '^(content-security-policy|x-content-type-options|referrer-policy|permissions-policy):'
```

After deploy, use production `curl` (below) and browser smoke tests.

### Production

```bash
curl -sI 'https://demos.blit386.dev/basics' | rg -i '^(content-security-policy|x-content-type-options|referrer-policy|permissions-policy):'
```

Smoke-test in a browser:

1. [basics](https://demos.blit386.dev/basics) - shell iframe loads (`frame-ancestors` must include `'self'`); WebGPU +
   source panel uses Pragmata Pro from `fonts.vancura.dev` (no CSP `font-src` violation in the console).
2. [image-output](https://demos.blit386.dev/image-output) - S triggers PNG download (`blob:`).
3. [crt-pipboy](https://demos.blit386.dev/crt-pipboy) - WebGPU post-process chain.
4. Embed check - demo iframe on [vancura.dev](https://vancura.dev) articles and [blit386.dev](https://blit386.dev) docs
   still loads (`frame-ancestors`).
5. [Site index](https://demos.blit386.dev/) and [/shots](https://demos.blit386.dev/shots) - tiles render (same-origin
   `img-src`), the Plausible requests to `blit386.dev/bt/` are not blocked (`script-src` / `connect-src`), and the
   lightbox opens.

Check the browser console for CSP violations after deploy.

## Related

- Security runbook (the parent hardening program, in the engine package):
  [`packages/blit386/docs/security/security-runbook.md`](https://github.com/blit386/blit386/blob/main/packages/blit386/docs/security/security-runbook.md)
  \- the deploy-headers row records the evidence for this page.
