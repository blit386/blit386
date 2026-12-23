# blit386-website (docs site)

Documentation site for [blit386.dev](https://blit386.dev): Fumapress 0.7.x on Waku (React 19 RSC), MDX via Fumadocs MDX,
Tailwind v4, TypeScript strict, deployed to Cloudflare Workers with Wrangler. Biome owns `.ts` / `.tsx` / `.json` /
`.css`, Prettier owns `.md` / `.mdx` / YAML, and there is no ESLint here.

Shared monorepo conventions (no emoji, dash typography, American English, commit format, DCO, `main` protection, compact
tables, …) live in the root [`CLAUDE.md`](../../CLAUDE.md) - read together with this file.

Scripts are `pnpm run <script>` from this package's directory (or `pnpm --filter blit386-website run <script>` from the
repo root); `package.json` is the list and `pnpm run preflight` is the gating set. `preflight` is `typecheck`, `test`,
`spellcheck`, `knip`, then `check:well-known-schemas`; it runs no build, so the build, `check:deploy-size`, and
`check:well-known-urls` run only in CI's `build-website` job. Production builds require `CLOUDFLARE=1`, which
`pnpm run build` already sets; `WORKERS_CI` works too, and `BLIT386_TWOSLASH` overrides either (see Twoslash). Test and
git-diff shell commands are rewritten by `rtk hook claude`; search and read tools are not - use the native Read/Grep for
exploration. **Run lint as `RTK_DISABLED=1 pnpm run lint`:** the hook rewrites `pnpm run lint` here into an `eslint`
call, which fails with `eslint: command not found` and is not a real lint result (the script is `biome check .`;
`pnpm exec biome check <files>` also works).

## Critical Rules

1. Public engine docs are generated, not authored here. Edit the canonical copy in `packages/blit386/docs/`. Everything
   under `content/docs/{api,guides,performance,reference}/`, `content/docs/build-a-game/`, and
   `src/data/api-history.generated.json` is gitignored build output that `build`, `typecheck`, `test`, and `dev`
   regenerate - never hand-edit it
2. Documentation ships with the change - update `content/` and run `pnpm run docs:links` from the repo root when adding
   links. `docs:links` is a root-only script (it enumerates every tracked `*.md` / `*.mdx` file via `git ls-files`
   regardless of cwd); this package no longer carries its own copy
3. No MDX comments. Prettier formats `.mdx` with the Markdown parser, so remark reads `{/* … */}` as emphasis and
   rewrites it to `{/_ … _/}`, which renders as visible italic text on the page. Delete the note or make it real prose
4. Conventional Commits with DCO sign-off (`git commit -s`). Scopes: `website`, `content`, `ci`, `docs`, `deps`,
   `config`. `main` is protected - land changes via PR
5. Every `git` subprocess spawned from `scripts/` passes `env: gitEnv()` from the root
   [`scripts/lib/git-env.mjs`](../../scripts/lib/git-env.mjs) - a monorepo-wide rule, see the root `CLAUDE.md`

## Where to Find Information

| Question | Where to look |
| --- | --- |
| Site and plugin config, layouts, global head, MDX component map | `press.config.tsx` |
| MDX collection config, Twoslash wiring | `source.config.ts` |
| Twoslash gate, compiler options, hover line cap | `scripts/twoslash-config.mjs` |
| Waku / Vite plugins | `waku.config.ts` |
| Generated MDX loader | `.source/` (gitignored; run `fumadocs-mdx` or `pnpm run typecheck`) |
| Engine API truth | `packages/blit386/docs/` in this monorepo - never this package |
| How the mirror is built | `scripts/sync-docs-from-engine.mjs` via `pnpm run sync:docs` |
| How the Build a Game pages are built | `scripts/sync-kit-pages.mjs`, the second half of `pnpm run sync:docs` - see Build a Game pages |
| Script test coverage | `scripts/__tests__/*.test.mjs` (`node --test`, via `pnpm run test:scripts`) |
| Worker plugin test coverage | `src/**/*.test.ts` (Vitest, via `pnpm run test:unit`) - see Test runners |
| Why every git subprocess passes `gitEnv()` | root `scripts/lib/git-env.mjs` |
| MCP server | `src/mcp-server.ts`, `public/.well-known/mcp/server-card.json`, `content/mcp-server.mdx` |
| Well-known artifact CI validation (digest, schema, URL reachability) | `scripts/check-well-known-schemas.mjs` (`check:well-known-schemas`, structural checks, no build needed), `scripts/check-well-known-urls.mjs` (`check:well-known-urls`, boots the built worker and makes real requests, needs `pnpm run build` first); the digest check itself lives in `scripts/__tests__/agent-skills-manifest.test.mjs` |
| Cloudflare size limits (25 MiB per asset, 64 MiB uncompressed Worker) | `scripts/check-deploy-size.mjs` via `pnpm run check:deploy-size` (needs `pnpm run build` first) - see Deploy |
| Cloudflare security headers | `public/_headers`, with the non-CSP values defined in `src/security-headers.ts` |
| Keeping the `.md` copies out of search results (`X-Robots-Tag: noindex` on `/*.md`, BT-939); the only `X-Robots-Tag` rule outside the `next` channel | the `/*.md` rule in `public/_headers`, guarded by `src/robots-headers.test.ts`. HTML and `Accept: text/markdown` responses never carry it |
| The CSP itself, and the nonce that replaces `'unsafe-inline'` | `src/csp.ts`, `src/csp-nonce.ts` - see Content-Security-Policy |
| The `ASSETS` binding type and a page's markdown (`core:get-text`), shared by the Worker plugins | `src/plugin-context.ts` |
| Worker var values (`BLIT386_CHANNEL`, `BLIT386_CSP_REPORT_ONLY`) shared by `scripts/patch-wrangler.mjs` and `src/` | `src/channel-vars.mjs` (plain `.mjs` so the Node script can import it) |
| The paste-a-prompt text (`/prompt.txt`) and its engine check | `public/prompt.txt`, `scripts/check-chat-prompt.mjs` - see Chat prompt |
| The homepage layout, first screen, prompt box and example games | `src/components/home-*.tsx`, `src/components/prompt-box*.tsx`, `src/data/chat-prompt.ts`, `src/data/home-examples.ts` - see Homepage |
| The left menu: shared props, blog entries, folder collapsing, tree lines | `src/components/docs-sidebar.tsx`, `src/blog-menu.ts`, `src/components/folder-collapse-nav.tsx`, `src/folder-scope.ts`, the `#nd-sidebar` rules in `src/left-menu.css` |
| The Plausible proxy (`/bt/*`), also used by the demos site | `src/analytics-proxy.ts` - see Analytics |
| The Plausible copy event and reading jsDelivr downloads | `src/data/prompt-copy.ts` - see Analytics |
| The static site search index (`/api/search`): tokenizer, camelCase splitting, size | `src/search-index.ts`, `staticSearchPlugin({ buildIndex })` in `press.config.tsx` - see Site search |
| A page's `<title>` / `og:title`: the brand prefix and the per-section suffix (`API reference`, `(Build a Game)`) | `src/page-title.mjs`, rendered by `src/page-meta.tsx`, which replaces fumapress's own page meta in the docs layout (a `layoutProps.children` transformer in `press.config.tsx`, BT-893) and in `BlogPage`; the blog listings apply it in `src/components/blog-page-meta.tsx`, and the 404 page in the `notFound` layout in `press.config.tsx`, whose body is `src/components/not-found.tsx`. An API page's heading gets the `API reference` suffix too, without the brand (`headingTitle`, swapped in by `replaceDocsHeading`); kit guides keep their plain heading, and the sidebar keeps the raw title |
| Sitemap priority, `changefreq` and `lastmod` (only synced docs pages have a date); `noindex, follow` on the blog tag pages | `sitemapPlugin({ getEntry })` in `press.config.tsx`, `renderListingMeta` in `src/components/blog-page-meta.tsx`. Router routes (`/blog`, `/blog/tags/...`) bypass `getEntry` and fumapress 0.7.3 appends them at priority 1 with no filter, so the `postbuild` step `scripts/patch-sitemap.mjs` drops the tag URLs from `dist/public/sitemap.xml` and sets `/blog` to 0.7 (BT-894) |
| What a page loads before its first paint: font preloads, modulepreload priority | `GLOBAL_HEAD` in `press.config.tsx`, the `postbuild` step `scripts/patch-modulepreload.mjs` - see First paint |
| A page's JSON-LD (`TechArticle`, `BlogPosting`, `WebSite`, dates, author, `BreadcrumbList`) | `buildPageJsonLd` in `src/page-json-ld.ts`, called from `meta.page()` in `press.config.tsx`; `dateModified` is the synced docs `lastModified`, `datePublished` and `author` are blog frontmatter (`getPostDate`, `src/data/authors.ts`), breadcrumb folder names are the content `meta.json` titles and a folder with no `index.mdx` is skipped (BT-900) |

Nine Fumapress `ServerPlugin`s are local to this package rather than upstream. Eight live in `src/`: `cspNoncePlugin`
(`src/csp-nonce.ts`), `channelHeadersPlugin` (`src/channel-headers.ts`), `analyticsProxyPlugin`
(`src/analytics-proxy.ts`), `markdownNegotiationPlugin` (`src/markdown-negotiation.ts`), `mcpServerPlugin`
(`src/mcp-server.ts`), `feedPlugin` (`src/feed.ts`), `methodGuardPlugin` (`src/method-guard.ts`), and
`staticSearchPlugin` (`src/search-index.ts`, the stock flexsearch plugin with different index options - see Site
search). The ninth, `blogIndexOgImagePlugin`, is defined inline in `press.config.tsx` to give `/blog` an OG card - plus
the `blog-post-date` helper (`src/blog-post-date.ts`, which exists because the framework's adapter cannot read a post's
`date` frontmatter). The rest of the chain in `press.config.tsx` is stock: blog, llms, sitemap, takumi OG images, and
link validation.

## Content-Security-Policy

`script-src` carries no `'unsafe-inline'` (BT-191). Inline scripts are allowed by a per-request nonce instead, which
takes three pieces:

| Piece | Role |
| --- | --- |
| `src/csp.ts` | The policy, defined once. `BASE_CSP` is the nonce-free form; `buildCsp(nonce)` adds the nonce to `script-src` |
| `public/_headers` | Serves `BASE_CSP` on every response Cloudflare returns from the ASSETS binding. Fail-closed default |
| `src/csp-nonce.ts` | Stamps a fresh nonce onto every `<script>` in a prerendered HTML response and replaces the header with `buildCsp(nonce)`; also adds `fetchpriority="low"` to modulepreloads (BT-914) |

The other security headers (`Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`,
`Permissions-Policy`) live in `src/security-headers.ts`, and `public/_headers` repeats them under the same drift test.
`public/_headers` only reaches `ASSETS` responses, so `cspNoncePlugin`'s wrapper adds any of the four a response lacks:
the responses the Worker builds itself (markdown negotiation, `/feed.xml`, `/mcp`, the 405, Waku's on-demand 404) used
to carry none of them (BT-772). Strict-Transport-Security is `max-age=31536000` only - no `includeSubDomains` or
`preload` until `demos.` and `next.` are confirmed https-only (BT-895). The http-to-https redirect is Worker code too
(`httpsRedirect`): the zone has no "Always Use HTTPS" redirect, so the wrapper answers any plain-HTTP request with a 308
to the same URL over HTTPS (a 308 so `POST /mcp` stays a POST). Only `blit386.dev` and its subdomains are upgraded, so
`wrangler dev` and `pnpm run start` stay on plain HTTP under any host, a LAN address included. It runs before the inner
fetch, so every plugin, including `methodGuardPlugin`, sees HTTPS requests only. The same wrapper turns the assets' 307
for a trailing-slash URL (`html_handling: "drop-trailing-slash"`) into a 308 when it points at the same path without the
slash.

The same wrapper gives a response that is not `text/html` and has no CSP of its own the script-free `NON_HTML_CSP`
(`src/csp.ts`: `default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`), so `/feed.xml`,
markdown negotiation, and `/mcp` are covered (BT-819). It is keyed on content type and is never a default for HTML:
under `waku dev` there is no `HTMLRewriter`, HTML comes back unstamped on purpose, and a nonce-free policy would block
its inline scripts. It is enforced even under `BLIT386_CSP_REPORT_ONLY`, which only concerns the HTML policy.
`public/_headers` does not repeat it - it only reaches `ASSETS` responses, which already carry `BASE_CSP`.

A nonce rather than hashes because the site renders statically (`mode: 'static'`): Waku's React bootstrap script and the
RSC flight payload `rsc-html-stream` injects are both per-page, so no fixed hash list covers them, and Waku's
`unstable_setNonce` only applies to request-time SSR. That leaves the Worker as the only place a nonce can be applied,
via `HTMLRewriter`.

Four things about this are load-bearing and easy to undo by accident:

- **`public/_headers` duplicates `BASE_CSP` by hand** - a static Cloudflare config cannot import. `src/csp.test.ts`
  compares the two character for character and fails if either is edited alone. Change the policy in `src/csp.ts` first,
  then copy the new line across.
- **`cspNoncePlugin` wraps the server entry's `fetch`, not a middleware.** A Fumapress `ServerPlugin` middleware never
  sees the response it would need to rewrite: Fumapress's own composer (`fumapress/dist/router/index.js`,
  `pluginsMiddleware`) keeps a downstream handler's returned `Response` in a local and returns it at the end, never
  assigning `c.res`. After `await next()`, `c.res` is still Hono's placeholder, and only its _headers_ reach the real
  response - merged in by Hono's `set res`. That is enough for `channelHeadersPlugin`'s `x-robots-tag`, and not enough
  to stamp a body.
- **The wrapper strips `etag` and `last-modified` from HTML, and `markdownNegotiationPlugin` strips `if-none-match` /
  `if-modified-since` on the way in.** Both halves are needed. A `304` for HTML is unanswerable once nonces exist: the
  client merges the `304`'s headers into its _stored_ body, so a fresh nonce lands on scripts carrying an older one and
  the whole page is blocked. Dropping the validators stops new copies from being revalidatable; dropping the
  conditionals stops copies cached before this shipped from getting a `304` today. `isHtmlAssetPath` in `src/csp.ts`
  decides which paths pay for it - hashed JS, CSS, and fonts keep their `304`s. The extensionless `/api/search` index is
  exempted by exact path (`SEARCH_INDEX_PATH`), and `public/_headers` repeats that path to give it a JSON `Content-Type`
  (which is what lets Cloudflare compress it) - a manual-sync pair.
- **The rewriting needs a real parser.** `<script` occurs inside the RSC flight payload as ordinary JSON string data, so
  a string replace corrupts pages. `HTMLRewriter` is a correctness requirement, not a convenience.

Rolling out a policy change: build with `BLIT386_CSP_REPORT_ONLY=1` (picked up by `scripts/patch-wrangler.mjs` as a
Worker var, the same mechanism as `BLIT386_CHANNEL`) and deploy to the `next` channel. That serves the new policy as
`Content-Security-Policy-Report-Only` and enforces nothing, so violations show up in the console without a blank page.
Never set it for production. The var is not wired into `.github/workflows/deploy.yml`, so this is a local build plus
`pnpm run deploy` today.

Verify a deployment with `curl -s -D - -o /dev/null <url> | grep -i content-security-policy`: the value must contain a
`nonce-` term, and a second request must return a different one. It has to be a GET - `curl -I` sends `HEAD`, which has
no body to stamp and correctly gets the nonce-free `BASE_CSP`.

`style-src` still has `'unsafe-inline'` - Fumadocs and Tailwind both emit inline styles, and removing it was out of
scope for BT-191.

## Chat prompt

`public/prompt.txt` is the one prompt the homepage asks a visitor to paste into a chat app or coding agent (BT-858,
design in `docs/homepage-research/homepage-design.md` 4.3 and 5). It is served byte for byte at `/prompt.txt`, and it is
the single source for the homepage's shown, copied and markdown text (BT-856): the page component must read it with a
Vite `?raw` import, never a pasted copy. The whole file is the copied string, so it holds no comments, and it stays
ASCII.

- **The idea line.** `My game idea: [describe your game in a sentence or two]` is the one line the homepage swaps for
  the visitor's idea. Keep that line whole if you reword the prompt.
- **The pin.** Both import lines name `https://cdn.jsdelivr.net/npm/blit386@x.y.z/dist/blit386.js` at the exact engine
  version. Never hand-edit it: it is a lockstep target (`CHAT_PROMPT_FILE` in `scripts/bump-lockstep.mjs`), so
  `pnpm run bump` rewrites it and `pnpm run bump:check` fails while it is stale.
- **The API check.** `scripts/__tests__/check-chat-prompt.test.mjs` (part of `test:scripts`) runs
  `scripts/check-chat-prompt.mjs`. It compiles every imported name and every `Name.member` chain on one (`BT.clear`,
  `BT.random.int`, `AudioClip.synth`) against the built engine's `dist/blit386.d.ts` with the TypeScript checker, and
  fails on any the engine lacks. It also fails if the two import lines differ, or if any line starting with `import` (or
  any `import {` later in a line) is not exactly `import { ... } from '<pinned jsDelivr URL>';` - such a line is
  reported, never skipped. It does not see members reached through a local (`rectA.isIntersecting`, `p.set`),
  `configure()` keys, or names in prose (the `synthPreset` list), so check those by hand when you edit them. It checks
  the working-tree engine, not the published pin: do not name an API before the release that ships it.
- **After an edit.** Run the proxy test in the release skill's "Re-test the chat prompt" section. The homepage examples
  were made from the old text (design doc 4.2). The kit's `import-a-chat-game` skill reads games built from this
  skeleton, so a change to the canvas id, the `#wrap` markup or the CSS reaches it too (see `packages/kit/CLAUDE.md`).

## Homepage

`/` is `content/index.mdx` like any other page, so llms.txt, markdown negotiation, the sitemap, the MCP server and the
share image read it with no special case (BT-856, design in `docs/homepage-research/homepage-design.md`). Only its
layout differs: `page:` in `press.config.tsx` is a `createLayoutSwitch` that sends the page with no slugs to
`createHomeLayoutPage({ layout: HomeContainer })` and everything else to `docsPageLayout`. `HomeContainer`
(`src/components/home-layout.tsx`) is fumadocs-ui's `DocsLayout` with the docs left menu (`DOCS_SIDEBAR_PROPS` in
`docs-sidebar.tsx`) around a plain content area, with no title block or table of contents. Its content is a centered
64rem column with the docs side padding (`home-layout.module.css`), using the whole width beside the left menu (no
table-of-contents gutter), and the first-screen block (`data-full-bleed`) spans the whole area, its headline and prompt
box back in the column. Every left menu shows only the three newest blog posts (plus the current one) and an "All blog
posts" link: `src/blog-menu.ts` adds the link, `src/left-menu.css` hides the rest, and the order comes from
`content/blog/meta.json` (a test keeps it newest first). The `/blog` URL is repeated by hand in those three places
(`BLOG_URL` in `blog-menu.ts` is the one code constant; `blog-index.tsx` reads it). Collapsing a folder while reading a
page inside it opens the folder's page (`src/components/folder-collapse-nav.tsx`, mounted in the root layout). In the
narrow-screen drawer, and for a folder with no page, it stays put and the folder and its parents stay colored through a
`data-holds-current` mark (`src/folder-scope.ts`, matched by name in `left-menu.css`). A folder that stays closed when
navigation lands inside it gets the same mark. The root page gets no title prefix (its layout keeps fumapress's own page
meta), so its frontmatter title carries "BLIT386 - " itself. A title that already starts with "BLIT386" (the root page,
the release posts) is left as it is (`pageTitle` in `src/page-title.mjs`). The title is rendered by React, not patched
into the built HTML, so the live tab keeps it after hydration (BT-893).

- **One prompt source.** `index.mdx` wraps `<include>../public/prompt.txt</include>` in `<PromptBox>`. fumadocs-mdx
  expands the include into a fenced block before the markdown export runs, and the `stringify` hook on the docs
  collection's `includeProcessedMarkdown` (`source.config.ts`, `UNWRAPPED_IN_MARKDOWN`) prints `HomeStart` and
  `PromptBox` as their children alone - the export otherwise keeps every JSX tag - so the page's markdown is plain
  markdown with the full prompt. `src/home-markdown.ts` (tested) rewrites those children on the way: the headline
  becomes an h2 under the exporters' own title h1, and the prompt fence loses the file's final newline. `PromptBox` is a
  server component that drops its children (keeping them out of the browser payload) and renders `PromptBoxClient`,
  which draws the editable box from `src/data/chat-prompt.ts`, a `?raw` import of the same file. Shown, copied and
  markdown text are one file; never paste the prompt into the MDX.
- **The first screen.** `<HomeStart>` (a server component) holds the headline, sub-line, `PromptBox` and developer line
  as MDX children and places them by CSS grid area (`src/components/home-start.module.css`, keyed on `h1`, the first and
  last `p`), so keep those four blocks in that order. Its client half (`home-start-client.tsx`) owns the band, the strip
  and the shared idea state. The countdown ring's 20 s CSS animation is the rolling clock: hover, keyboard focus, focus
  in the game (a window `blur` listener, plus whether the pointer is over the game, since Firefox reports `<body>` as
  active during that blur: CSS cannot see focus inside a cross-origin iframe) and the idea field pause it, typing an
  idea stops it for the visit, and `prefers-reduced-motion` removes it. The game itself starts only after `load` (or 5 s
  after hydration, if a stalled image or script holds `load` back) and an idle moment (`requestIdleCallback`, 2 s
  timeout, a zero `setTimeout` where it is missing). Until then the ring is shown but paused (through `data-paused`, so
  the strip does not shift when it starts) and the band holds an empty box the game's size showing the fill color, not
  an iframe without `src`, which would take keyboard focus and be announced as an empty game. On a phone that runs the
  cross-origin iframe on this page's main thread, the engine boot is a ~420 ms long task in mobile Lighthouse, and this
  keeps it out of parsing and hydration (BT-903, `src/home-start-client.test.ts`). An earlier start (idle after
  hydration, not waiting for `load`) was measured and dropped: the iframe then delays `load` itself and TBT rose.
  Lighthouse only sees the game's cost with site isolation off
  (`--disable-site-isolation-trials --disable-features=IsolateOrigins,site-per-process` in `--chrome-flags`); default
  headless Chrome runs the iframe in its own process. The server HTML has no game, so a visitor without JavaScript sees
  only the fill color.
- **Phones (BT-936, design doc section 10).** CSS alone decides what shows (`home-start.module.css`, end of file), so
  the server HTML and hydration agree, and the layout changes only below `48rem` (the caption swap at the end applies at
  any width). Below `48rem` (narrow) the prompt box folds behind "Show the prompt" (`data-folded`; a failed copy unfolds
  it to show the Ctrl+C fallback) and the strip takes two lines: name, arrows and a "2 / 6" counter in place of the dots
  (44px targets), then the caption. Narrow and `(pointer: coarse)` (phone) adds "Send this to my computer" as the
  primary button (`src/data/send-link.ts`, tested: `navigator.share` with the homepage URL and one line, a copied link
  where share is missing or refused, a closed share sheet changes nothing, never the typed idea), "Copy the prompt" in
  the card color, "...your AI app" after a copy, and hides the sub-line (the first `p`) so both buttons stay near the
  first screen (owner, BT-936). A narrow desktop window keeps the desktop buttons and sub-line. On any
  `(pointer: coarse)` device an example without `touch: true` shows "Best with a keyboard" in place of its caption.
- **Example games are data.** Each is `packages/demos/public/examples/<slug>.html` (the chat app's file, unedited) plus
  `<slug>.json` (name, idea, app, plan, model, date, prompt blob, prompt commit, fill color, and an optional `touch`
  flag, true only for a run made with the touch-aware prompt, BT-935). `src/data/home-examples.ts` globs the JSON at
  build time, validates it with zod (a bad file fails the build), and builds the caption; a `promptBlob` other than the
  git blob SHA of today's `prompt.txt` (`gitBlobSha`, the same value as `git hash-object`) adds "an earlier version of
  the prompt" and a link to `prompt.txt` at `promptCommit`, the full SHA of a commit holding the exact text the run used
  (not a release tag: the 1.9.2 tag predates the file). Any edit to the prompt counts, not only a pin bump. Record both
  with `git rev-parse HEAD` and `git rev-parse HEAD:packages/website/public/prompt.txt` when the run is made;
  `home-examples.test.ts` checks every committed example's blob against its commit. With no files the band and strip are
  not rendered; with one there is no ring, arrows or dots. The game runs in a sandboxed iframe (the same sandbox as
  `DemoEmbed`), with the engine's `?nosplash&nooverlay` URL flags so its 20 s show the game itself and its file stays
  unedited (an explicit `isSplashEnabled` or `isOverlayEnabled` in the game's `configure()` beats them, and `?nooverlay`
  needs engine 1.10.0, so check both when adding an example), from demos.blit386.dev (next.demos.blit386.dev on the next
  channel, so `main` can be checked before a tag: `examplesOrigin`), whose `/examples/*` CSP allows jsDelivr
  (`packages/demos/docs/SECURITY-HEADERS.md`); blit386.dev's own CSP frames only demos.blit386.dev, plus
  `NEXT_DEMOS_ORIGIN` on the next channel (`buildCsp(nonce, nextChannel)`, stamped per request from
  `c.env.BLIT386_CHANNEL` by `src/csp-nonce.ts`). Only runs from a chat app that passed BT-859 belong there, and a new
  example needs a demos deploy before the website shows it working.

## Analytics

Plausible is the only analytics (no cookies, so no banner). Blocklists refuse requests to `plausible.io`, so
`src/analytics-proxy.ts` (tested) serves its script and event endpoint from this domain under `/bt/`, for this site and
for demos.blit386.dev. It forwards the visitor's address and browser headers; without them Plausible merges visitors or
silently drops the event as a bot. Bodies are bounded like `/mcp` (`MAX_BODY_BYTES`: `411`, `413`). After a deploy,
check the address it sees (nothing is recorded; it must print your own public IP):
`curl -s https://blit386.dev/bt/event -H 'X-Debug-Request: true' -H 'Content-Type: text/plain' -d '{"n":"pageview","u":"https://blit386.dev/","d":"blit386.dev"}'`.
`press.config.tsx` loads the script and the inline `window.plausible` queue stub in the global head; the stub is an
ordinary `<script>`, so `cspNoncePlugin` stamps it like any other. On its own the script records page views,
`engagement`, outbound clicks, form submissions and file downloads (the options baked into the `pa-` script). The first
custom event is the homepage's "Copy the prompt" button (BT-860): `src/data/prompt-copy.ts` (tested) sends
`PROMPT_COPY_EVENT` with `idea: edited | example | placeholder` (`placeholder` only when no example game is shown) after
the clipboard write succeeds, or when the visitor copies from the manual Ctrl+C fallback box (its `copy` event). The
copy works the same when a blocker removes Plausible. The event shows in the dashboard only once a custom-event goal
with that exact name exists in Plausible's site settings; the `idea` property needs no setup. The second is the phone
layout's "Send this to my computer" (BT-936): `src/data/send-link.ts` (tested) sends `SEND_LINK_EVENT` with
`method: share | copy` after the share sheet or the link copy succeeds; a closed share sheet sends nothing. It needs its
own goal with that exact name.

jsDelivr downloads stand in for chat-made games actually running (they load the engine from the CDN):
`curl -s https://data.jsdelivr.com/v1/stats/packages/npm/blit386 | jq .hits.total` is the last month's hits
(`.hits.dates` has them per day); add `?period=week` (or `day`, `year`) for another window, and `/versions` before the
query for hits per version.

## First paint

Every page's LCP element is a text paragraph, so its LCP is render delay: how long the HTML waits for the CSS while
other early requests share the link (BT-901).

- **The fonts stay preloaded.** `GLOBAL_HEAD` in `press.config.tsx` preloads PragmataPro and both DegularText weights
  from `fonts.vancura.dev` (behind a `preconnect`) and the self-hosted DepartureMono. PR #1139 dropped the three remote
  preloads: LCP improved (the table below), but body text then stayed in the fallback font for about 2 s instead of 0.5
  s, a visible flash worst in the dark theme, so they went back (owner decision, 2026-12-08). Do not drop them again for
  an LCP number alone. DepartureMono (headings, the homepage headline) is self-hosted and 22 KB, and dropping its
  preload measured no gain. `font-display: swap` in `src/app.css` must stay.
- **The fallback fonts match the web fonts' size.** The `... Fallback` `@font-face` rules at the top of `src/app.css`
  scale local fonts to DegularText and PragmataPro, so text keeps its line breaks when the web font replaces them
  (#1311). `size-adjust` is the web font's text width divided by the local font's, over the text of five docs and blog
  pages; the ascent and descent overrides are the web font's own (1.023 / 0.304 and 0.952 / 0.183 em) divided by
  `size-adjust`. Recompute them when a font file changes. They must stay ahead of `system-ui`: the Linux machine behind
  pagespeed.one resolves that to a monospaced font, which was most of the homepage's desktop CLS. DepartureMono has no
  such rule. A character the web font lacks stays in the scaled font for good: accents and box-drawing lines in code now
  keep the column width, on the 4 of 123 pages where that changed the final layout.
- **Modulepreloads load at low priority.** React emits one `<link rel="modulepreload">` per client chunk (19 per page,
  about 340 KB gzip), all High priority: `@vitejs/plugin-rsc` lowers only chunks outside the client entry's graph, every
  chunk here is inside it, and neither it nor Waku has an option. The last `postbuild` step,
  `scripts/patch-modulepreload.mjs`, adds `fetchpriority="low"` to each tag in `dist/public/**/*.html`, so the CSS loads
  ahead of the JavaScript (the font preloads still share the link with it). The JS still starts at parse time, and
  hydration ended up to 0.9 s later than in the font-preloads-dropped row (devtools TTI below). A string replace is
  enough here, unlike the nonce stamping (see Content-Security-Policy): it changes only `<link>` tags carrying
  `rel="modulepreload"` with bare quotes. Page text escapes `<` and the RSC flight data and JSON-LD escape their quotes,
  so neither can hold one; a hand-written inline script with that literal in a JS string would be rewritten too, and
  none exists. It skips a tag that already has a `fetchpriority`, and fails the build when a page carrying Waku's
  hydration bootstrap (`globalThis.__WAKU_HYDRATE__`, a manual-sync copy of Waku's output) has no modulepreload (or when
  no page has one), so a framework change cannot make it a silent no-op. It patches files only: the 404 Waku renders on
  demand in the Worker for an unknown URL gets the same `fetchpriority="low"` from `src/csp-nonce.ts` (BT-914), so keep
  the two rules in step. Lowering the tags leaves simulated LCP where it was (the simulation still counts every request
  that starts before the paint); removing them outright cut it by 0.6-0.7 s, but made hydration up to 1.25 s later than
  before under real throttling.

- **Images are lazy.** React 19 hoists a head `<link rel="preload" as="image">` for every `<img>` that is not
  `loading="lazy"`, so the homepage used to preload both theme logos and all 12 featured-demo thumbnails (14, none of
  them the LCP element). `SidebarLogo` and `DemoShowcase` set `loading="lazy"`, which leaves 0; the theme variant hidden
  by CSS is not fetched until a toggle. A new `<img>` that is not first-screen content needs the same (BT-915).
- **The table of contents column is reserved early.** fumadocs-ui sets `--fd-toc-width` through a `:has()` on `#nd-toc`,
  which comes after the whole article, so a long page painted at full width and then narrowed. The
  `#nd-docs-layout:has(> [data-toc-popover])` rule in `src/app.css` sets it from the popover, which comes before the
  article (#1310). Its `268px` and `80rem` copy the library's values, so re-check them on a fumadocs-ui bump. A plain
  local load does not show the jump: the HTML has to pause inside the article, after the first paint. Loaded that way at
  1350px, CLS went from 0.36 to 0.09 on api/core and from 0.35 to 0.01 on guides/input (2026-12-21).
- **Few full-page style passes.** Restyling a long docs page (about 6,500 elements on api/core) is the largest part of
  its startup work, so nothing should trigger it without need (#1313). Two things did. `:has(...)` in front of a
  descendant `*` in `src/app.css` caused a full pass on every load and made the others slower, though it matched only an
  open dialog; the dialog rule is now a plain `[role='dialog'] *`. And next-themes' `disableTransitionOnChange`, which
  fumadocs turns on, adds and removes a `* { transition: none }` style on every load; `press.config.tsx` turns it off.
  The site has no theme switch (`themeSwitch` is off), so the one visible effect is a 0.25 s fade of the left menu when
  the system theme changes; adding a switch means looking at this again. At 412px with a 4x CPU slowdown, api/core went
  from 6 full passes to 3 and guides/input too; total blocking time went from 329 to 219 ms and from 308 to 191 ms
  (2026-12-21, medians of 4 local runs). To find a trigger, record a trace with the
  `disabled-by-default-devtools.timeline.invalidationTracking` category and look for `UpdateLayoutTree` events with a
  high `elementCount`.

Measured on 2026-12-08 with mobile Lighthouse 12 against a local production build behind a gzip proxy (wrangler serves
no compression), 3 runs each, home / getting-started / api/palette:

| Build | Simulated LCP | Simulated FCP | Devtools-throttled LCP | Devtools TTI |
| --- | --- | --- | --- | --- |
| Before | 4.22 / 4.50 / 4.78 s | 3.47 / 3.62 / 3.77 s | 2.04 / 2.14 / 2.38 s | 9.21 / 4.74 / 5.76 s |
| Font preloads dropped | 3.93 / 3.85 / 4.00 s | 3.47 / 3.62 / 3.77 s | 1.71 / 1.74 / 1.90 s | 8.84 / 4.38 / 5.46 s |
| Plus low-priority modulepreloads | 3.93 / 3.85 / 4.00 s | 1.21 / 1.36 / 1.51 s | 1.58 / 1.60 / 1.69 s | 8.81 / 5.32 / 5.89 s |

The rows are cumulative, and the font row no longer ships. The current build (font preloads kept, modulepreloads low)
was not measured. The difference between the last two rows is the low-priority gain without the font preloads; with them
back the CSS shares the link with the fonts again, so the gain on the live site may be smaller.

On mobile, before the matched fallback fonts, CLS stayed at 0 on home and getting-started; api/palette showed about 0.09
when DegularText swapped in, the same with and without the preloads under devtools throttling (0.09-0.13 in simulated
runs without the font preloads, 0-0.09 with them). Preloading only DegularText Regular measured no gain. The simulation
is deterministic, so cells repeated across rows are real repeats, not copies. The simulated figure is what PageSpeed
Insights shows; it counts every request started before the first paint against LCP, so real throttled loads paint well
before it. Without the font preloads text appeared 0.6-0.7 s sooner on a throttled load but stayed in the fallback font
for about 2 s instead of 0.5 s, the flash that brought the preloads back.

CLS caused by the font swap alone, before / after the matched fallback fonts (2026-12-21, production build in headless
Chromium, web fonts held back until after the first paint). "Linux" is a simulation of a monospaced `system-ui`:

| Page | macOS | Linux |
| --- | --- | --- |
| Home, 1350px | 0.002 / 0 | 0.267 / 0 |
| guides/input, 1350px | 0.015 / 0 | 0.195 / 0 |
| api/core, 1350px | 0.059 / 0.001 | 0.198 / 0.001 |
| api/core, 360px | 0.077 / 0.001 | 0.127 / 0.001 |

## Test runners

Two, deliberately, matching the split `packages/blit386` already runs:

| Suite | Runner | Script | Covers |
| --- | --- | --- | --- |
| `scripts/__tests__/*.test.mjs` | `node --test` | `test:scripts` | The build and sync scripts |
| `src/**/*.test.ts` | Vitest | `test:unit` | The `ServerPlugin`s that run in the deployed Worker, the `src/data/` modules with logic (including the browser-side `prompt-copy.ts`), plus `public/webmcp.js`, the left menu's folder rules (`src/folder-scope.ts`, on `happy-dom`), the build-time search index round trip through fumadocs' browser client (`src/search-index.ts`, on `happy-dom`), and when the homepage band starts its game (`src/home-start-client.test.ts`, on `happy-dom`) |

`pnpm run test` runs both, the second with coverage; `preflight` and the `quality-website` CI job call it, so neither
needs its own wiring. The `scripts/**` suite stays on `node --test` because it is `node:assert` throughout, it finishes
in under a second, and rewriting it would be churn with no gain.

**Vitest, not `@cloudflare/vitest-pool-workers`.** The pool runs tests inside `workerd`, which would exercise the
`ASSETS` binding and `c.env` against the real runtime instead of a double, and it is version-compatible (it peers
`vitest ^4.1.0`, the same major this workspace resolves). It was still the wrong trade here:

- The contract with `ASSETS` is one method and one status check - `assets.fetch(request)`, then `status !== 404`. A
  double is faithful to that. `run_worker_first` is Wrangler configuration rather than code, and
  `scripts/__tests__/patch-wrangler.test.mjs` already asserts it.
- A real binding needs `assets.directory` pointing at `dist/public`, which exists only after a full build - and
  `preflight` runs `test` before `build`. A fixture directory avoids that at the cost of a second, test-only Wrangler
  config to keep in step with the real one.
- It would weaken the `channel-headers` test. Under `nodejs_compat` `workerd` copies Worker vars into `process.env`, so
  inside the pool the two always agree and a `process.env` implementation would pass. Under Node the test can point
  `process.env.BLIT386_CHANNEL` at the opposite value from `c.env` and assert the binding still wins - which no
  `process.env` implementation can pass.

Accepted gap: nothing here exercises `workerd`'s response-header mutability. BT-464 asked whether that gap hid a bug -
`channel-headers.ts` mutates the `ASSETS` response in place, which the fetch spec forbids - and the answer was no:
workerd does not enforce the `immutable` guard, confirmed against the deployed `blit386-next` Worker. The reasoning is
recorded in `src/channel-headers.ts` beside the line in question; do not re-derive it. Revisit the choice if `src/`
grows a Durable Object, KV, or any code that branches on real binding semantics rather than on a single `fetch`.

Shared harness in `src/__test__/` (same convention as the engine package): `hono-context.ts` fakes the Hono context and
the `ASSETS` binding, `press-context.ts` fakes the Fumapress `AppContext`, loader, pages, and adapters. `hono` is not a
dependency here - it arrives only as a transitive type through `fumapress` - so the Hono types are recovered
structurally from `ServerPlugin['createMiddlewares']` rather than imported. Keep it that way; adding `hono` as a
devDependency to make a test read better would pin a version this package does not otherwise control.

Two behaviors in that suite are regression guards rather than ordinary coverage, and both were verified by mutation
(break the implementation, watch the test go red) rather than only by passing: `channel-headers.ts` reading the channel
at request time, and `markdown-negotiation.ts` forwarding to `ASSETS` and falling through only on a 404. If you refactor
either, expect those tests to be the ones that stop you.

`src/webmcp.test.ts` covers `public/webmcp.js`, the browser-side WebMCP bridge - a different shape of problem from the
`ServerPlugin`s above, since it is a plain `<script defer>` (`press.config.tsx`), not `type="module"`, with no
`import`/`export` of its own. It is deliberately outside `tsconfig.json`'s `include` (it targets `document.modelContext`
/ `navigator.modelContext`, an experimental API with no `lib.dom.d.ts` types), so the test reads the file as text and
runs it with `vm.runInThisContext({ filename })` against stubbed `document` / `navigator` / `window` / `fetch` rather
than statically or dynamically `import`-ing it - TS refuses to import a non-module script anyway, and doing so would
pull the file back into the type-checked program. The `filename` option is required, not cosmetic: without it,
`@vitest/coverage-v8` attributes execution to an anonymous `evalmachine` script and `public/webmcp.js` reports 0%
despite full coverage. `public/webmcp.js` is included in `vitest.config.ts`'s `coverage.include` for exactly this reason
\- it is the one file under `public/` with real branching logic (the `navigate` tool's path-injection guards), unlike
the static `.well-known/` JSON.

## What is hand-authored and what is generated

Hand-authored: `content/index.mdx`, `showcase.mdx`, `community.mdx`, `mcp-server.mdx`, the root `content/meta.json`,
`content/blog/**`, and under `content/docs/`: `index.mdx`, `getting-started.mdx`, `faq.mdx`, and the root `meta.json`.

Blog frontmatter `tags` must be slugs (lowercase letters, digits, single hyphens): fumapress turns each tag into a route
path unencoded, so `game jam` or `a/b` fails the whole static build with an error that names no post. `blog` in
`source.config.ts` enforces it, so a bad tag fails `build` (and `dev`) with the post file named (BT-930).

Generated, gitignored, never hand-edit: every `content/docs/<section>/<topic>.mdx` (flat files, not folder `index.mdx`),
the section `meta.json` files, and `src/data/api-history.generated.json`. All of `content/docs/build-a-game/` is
generated too (see Build a Game pages). They are not in git: `pnpm run sync:docs` writes them, and `build`, `typecheck`,
`test`, `dev`, and `dev:twoslash` all run it first, so a fresh checkout needs no extra step. Anything that reads them
outside those scripts (`knip`, `test:scripts` alone) needs one `sync:docs` run first.

Doc frontmatter: `title` required; `description`, `icon`, `full` optional. Sidebar order comes from an optional
`meta.json` / `meta.yaml` per folder. When hand-authored content links to API reference, use site-absolute paths
(`/docs/api/...`), never GitHub URLs - the published pages live here.

## Documentation mirror

`packages/blit386/docs/*.md` is the single source of truth. `scripts/sync-docs-from-engine.mjs` reads the subset listed
in the engine package's `docs/_sitemap.json` and writes matching MDX into `content/docs/`. **The manifest, not the
script, owns which docs publish, their URL, sidebar order, and subtitle** - the script carries no per-page knowledge, so
adding a page means editing the manifest in `packages/blit386` and re-running the sync, with no change here.

The mirror is a build artifact (BT-752): gitignored, regenerated by `build`, `typecheck`, `test`, `dev`, and
`dev:twoslash`, and never committed, so an engine doc edit is a one-file change with nothing to keep in step. Every
deploy builds from a checkout, which is what makes this safe. The source resolves from `ENGINE_DOCS_DIR` (default
`../blit386/docs`, the sibling `packages/blit386/docs` in this monorepo). `sync:docs:watch` re-syncs on every change
alongside `pnpm run dev`.

**`lastModified` comes from `git log --follow` on the engine source doc, so the sync needs full git history.**
`--follow` sees past the commit that moved the engine into `packages/blit386/`. A shallow clone does not make that
lookup come back empty: its grafted boundary commit makes every file look added there, so every page would silently
carry the HEAD commit's date. The generator therefore fails before writing anything when the repo is shallow
(`assertFullHistory`), and fails on any page whose source has no commit - a new or renamed doc has to be committed
before `sync:docs` (and so `dev`, `typecheck`, or `build`) will run. Every CI and deploy job that builds the site checks
out with `fetch-depth: 0` for this reason; locally, `git fetch --unshallow` fixes a shallow clone.

What the generator does: drops the source H1 (the title comes from it), drops a lead paragraph duplicating the
description, rewrites intra-doc links to site paths (`/docs/...`) and everything else to absolute GitHub URLs resolved
against the monorepo root (`blob/main/packages/blit386/docs/...`), adds frontmatter (`title`, `description`, and
`lastModified` from git, consumed by `docsPageLayout`; `lastModified` is always a UTC `+00:00` timestamp, because newer
git prints `Z` for the same instant and the generator normalizes it, so the output does not depend on the local git
version), strips HTML comments (warning about any that look like real content, and failing the sync on a `<!--` with no
`-->`, naming the file, the body line and its text; a literal `<!--` belongs in inline code), and copies
`packages/blit386/docs/_api-history.json` across. There is no `editUrl`: the site renders no edit link (see
`docsPageLayout` in `press.config.tsx`).

MDX components: the generator passes PascalCase tags through verbatim and is MDX-aware, escaping stray braces in prose
while leaving JSX expression props (`type={{ ... }}`, `items={[ ... ]}`) intact. Any component the engine docs use must
be registered in `press.config.tsx` (`fumadocsMdx({ getMdxComponents })`) or the build breaks - `Callout`,
`Card`/`Cards`, and code blocks come from `defaultMdxComponents`; the rest are added explicitly. `Card href` is a JSX
prop and is **not** link-rewritten, so engine docs must use site-absolute `/docs/...` values.

Contributor-only engine pages (developer-experience-guide, documentation-and-versioning-guide, tooling, voice,
`security/*`, the docs README) are intentionally unmirrored - leaving them out of the manifest keeps them link-only on
GitHub.

The `Since`, `ApiAvailability`, and `PageChangelog` components all read `src/data/api-history.ts`, a typed loader over
the generated JSON. Never add a symbol to that JSON here; fix `packages/blit386` and re-sync.

## Build a Game pages

`scripts/sync-kit-pages.mjs` (run by `pnpm run sync:docs` after the engine mirror, so every build regenerates it) owns
`content/docs/build-a-game/` outright: it deletes the folder and writes the start page, the JavaScript starter project
(the scaffolder's `templates/` with placeholders filled), `AGENTS.md`, and every kit guide, skill, and rule from
`packages/kit/content/`, plus the demos listed in `FIRST_GAME_EXAMPLES` as example pages. They exist so an agent with
only the docs MCP connector and no scaffolded project can build a game (BT-557). Every page opens with the version it
was written for: the engine changelog's `## X.Y.Z - Unreleased` version when there is one (kit content on main already
teaches it), otherwise the published lockstep version. The starter project always pins the published version, since an
unreleased one is not on npm. Adding or dating that changelog heading, and every release bump, reaches these pages on
the next build. CI's `quality-website` job runs on changes to those sources as well as this package.

Two size limits shaped it, both measured with `wrangler deploy --dry-run`:

- Every page's compiled MDX module ships in the Worker. When these pages landed, each page was also prerendered into
  `__waku_build_metadata.js`, which put them at roughly 3.5x their source size after gzip: all 48 demos took the Worker
  from 4.1 MB to 8.9 MB gzip against what was then a 10 MiB compressed limit, and the 15 in `FIRST_GAME_EXAMPLES` kept
  it near 6.2 MB. Cloudflare has since dropped the compressed limit and that second copy is now stripped after the build
  (see Deploy, Size limits), but the selection stands. `pnpm run check:deploy-size` fails if adding demos breaks the
  Worker budget.
- The client search index `/api/search` is a single static asset, capped at 25 MiB per asset; it was 17.1 MiB before
  these pages and their prose alone pushed it to 27 MiB. `staticSearchPlugin({ buildIndex })` in `press.config.tsx`
  indexes the subpages by title and description only (`KIT_PAGES_PREFIX`, a manual-sync copy of the script's `SECTION`).
  That was measured under the old `full` tokenizer. With the prefix-only index (see Site search) the asset is about 14.4
  MiB with the trim taken out, against 9.30 MiB with it, and the trim stays. The MCP server's `search_docs` scans full
  text and is unaffected.

## Site search

Search runs in the browser: `mode: 'static'` builds one FlexSearch index at build time, exports it as the static asset
`/api/search`, and fumadocs' stock static client (`flexsearchStaticClient`, via the plugin's default search dialog)
fetches and imports it. Cloudflare caps a static asset at 25 MiB uncompressed, so the index size is a deploy limit (see
Deploy, Size limits); the gzip transfer is a fraction of it.

**The index loads on first open, not with the page.** `flexsearchStaticClient` fetches the index the moment it is
created, and fumadocs-ui's `SearchProvider` mounts the dialog (creating the client) at page load unless `preload` is
`false`. With the default, every page view downloaded the whole index (2.2 MB compressed, 75-80% of the bytes of the
pages measured on 2026-12-07) and imported it on the main thread; mobile Lighthouse runs of `/` and `/docs/api/palette`
showed an unattributed 430-440 ms task at about the point that import would run. `createRootLayout`'s
`providerProps.search.preload: false` in `press.config.tsx` defers both to the first time search opens, and that first
search waits for the download.

**Pointing at a search button starts the download early** (BT-904). `SearchWarmup` (`src/components/search-warmup.tsx`,
mounted in the root layout) listens for `pointerover` and `focusin` on the fumadocs search toggles (`[data-search]`,
`[data-search-full]`). A touch pointer is ignored, so scrolling past the button costs no mobile data; tabbing onto it
with the keyboard does start the download. Through a dynamic import, so the FlexSearch client stays out of the eager
bundle, it calls `flexsearchStaticClient` with the same `from` the default dialog uses. The client caches its fetch per
`from`, so the dialog reuses that download; it must stay equal to fumapress's `resolveBaseUrl(BASE_URL, '/api/search')`
or the index downloads twice. The client caches a failed download too, so a failed warm-up is logged with `console.warn`
and search stays failed until a reload, as a failed first open always did. Nothing is fetched at load, on idle, or on
the hotkey (the hotkey opens the dialog, which starts the fetch anyway). The dialog's only loading sign is stock: once a
query is typed, `isLoading` pulses the search icon in the input and the list stays empty.

**The tokenizer was the size, not the content** (BT-885). fumadocs-core's `createDocument()` defaults to
`tokenize: 'full'`, which indexes every substring of every word; that term map was 21.75 of the 24.54 MiB the asset
reached on 2026-12-05. `src/search-index.ts` builds with `tokenize: 'forward'` (prefixes only), which took it to 9.30
MiB. Measured on the same documents: `forward` alone (without the camelCase splitting described below) 9.06 MiB,
`strict` 3.22 MiB (but typing `pal` or `spr` finds nothing), `resolution: 3` 0.24 MiB less than `forward` (0.63 MiB less
under `full`), and dropping the text of the changelog, the biggest page, only 4.7 MiB. Splitting the index across
several assets is not an option without replacing the client: it fetches one URL and imports it into one document.

Three things make this work, and are easy to break:

- **The plugin re-implements `createPages`.** fumapress 0.7.3's `flexsearchPlugin` forwards only `buildIndex`, not
  FlexSearch's `document` options, so `staticSearchPlugin` spreads the stock plugin (keeping the `init` that registers
  the static search dialog) and repeats its six-line `createPages` with `document: SEARCH_DOCUMENT_OPTIONS`. Re-check it
  on a fumapress bump.
- **The client is still configured for `full`.** That is fine because FlexSearch reads `tokenize` only when adding, not
  when searching, so the stock client imports a `forward` index unchanged. `src/search-index.test.ts` builds an index
  through the plugin's `createPages` and searches it with the real `flexsearchStaticClient`, so a fumadocs change to the
  client's encoder (accent folding, lowercasing), or a dropped `document` option, turns it red.
- **CamelCase splitting runs at index time only.** `forward` alone stops `noise` from finding `PerlinNoise`.
  `normalizeSearchText` appends each mixed-case word's parts (`drawSprite draw Sprite`, `IBTDemo IBT Demo`; a plural
  acronym such as `APIs` stays whole), in a custom `normalize` because FlexSearch lowercases before its `prepare` hook.
  Queries are still encoded by the client's default normalize, so for anything without camelCase `normalizeSearchText`
  must return what that default does - a manual-sync copy of the normalize branch in flexsearch's `src/encoder.js`.

What it costs: true mid-word matches are gone (`turn` no longer matches `return`). Under `full` those were mostly noise,
since the encoder also collapses double letters: `seed` used to match 269 entries, largely words like "used", and
matches 83 now. Compared through the real client on 20 queries (API symbols, guide topics, blog phrases, prefixes), 12
kept the same top five pages; the rest dropped those junk matches or reordered the top five. The most visible shift:
`hot reload` now lists the Hot Reload guide fifth rather than second.

## Twoslash

`fumadocs-twoslash` renders type-on-hover popups and `// ^?` callouts for blocks tagged ` ```ts twoslash `. Wired in
`source.config.ts`, popup components registered in `press.config.tsx`, CSS from `src/app.css`. `throws: false` means a
block that fails compilation degrades to plain highlighting instead of crashing the build. Correctness is
`packages/blit386`'s job - every twoslash block there must be self-contained or use a `// ---cut---` preamble.

`blit386` is a `workspace:*` devDependency (BT-414), not a pinned npm version - Twoslash resolves its type declarations
from `packages/blit386/dist`, so a doc can reference and validate unreleased engine API before it ships, and the engine
must be built (`pnpm --filter blit386 run build`) before this package's `build` in every CI/deploy job that runs one -
and now before `pnpm run dev:twoslash` too, since dev can run the transformer as well. `pnpm run test` and
`pnpm run build` self-heal a missing `packages/blit386/dist` automatically - both are prefixed with the shared
`scripts/ensure-engine-built.mjs` at the repo root (BT-480), the same guard `packages/demos` already runs (BT-399), so a
freshly created checkout or git worktree builds the engine once instead of failing `test` with a TS2307 inside Twoslash
compilation. Because `throws: false` swallows a failing block into plain highlighting rather than an error, a regression
here is silent. `grep -c twoslash-hover "dist/public/docs/<page>/index.html"` after a build (`<page>` is a placeholder,
e.g. `api/random`; keep it quoted or the shell reads `<`/`>` as redirection) is only a page-wide smoke check, not proof
a specific block typechecked - a page with several blocks can show a nonzero count while one block still silently failed
(see BT-427). To confirm one block specifically, grep the built HTML for a distinctive identifier from that block's
source and check whether it renders as a hoverable `twoslash-hover` token instead of plain syntax-highlighted text.

### Hover size

**Popups ship packed, once per page** (#1312). Popup content is not in the server-rendered DOM (Base UI renders no
closed popover); its only copy is the inline RSC flight payload. As plain MDX every highlighted token there was a React
element with a two-theme style object, and every occurrence repeated its popup in full. `rehypePackPopups`
(`scripts/twoslash-popup-tree.mjs`, in `rehypePlugins` so it runs after the highlighter) now turns each popup's content
into a compact JSON string, and `TwoslashPopupContent` (`src/components/twoslash-popup.tsx`) builds the elements from it
when the popup opens, with fumadocs' own code block and link components. The two files share the format by hand;
`src/twoslash-popup.test.ts` runs one against the other. Popups with equal content share one `{ json }` object in a
module-level array, and React writes an object it has already sent as a short reference. That sharing is silent if it
breaks, so compare page sizes after a React or Waku bump. A new component inside popups needs an entry in that file's
`COMPONENTS`; any other tag renders as plain HTML.

Measured on one build before and after (2026-12-21, uncompressed HTML / gzip):

| Page | Before | After |
| --- | --- | --- |
| api/core | 1265 / 129 KiB | 846 / 111 KiB |
| guides/input | 1453 / 105 KiB | 725 / 81 KiB |
| api/rendering | 1498 / 106 KiB | 771 / 84 KiB |
| api/palette | 839 / 70 KiB | 497 / 57 KiB |
| api/audio | 1266 / 89 KiB | 665 / 68 KiB |

The Worker upload went from 33.12 to 20.96 MiB. Startup gains little: total blocking time at a 4x CPU slowdown fell
about 9%, because most of that work is style recalculation (see First paint). Even a build without any popups had only
about 30% less blocking time.

Before that, a long hover type cost kilobytes per occurrence. The `BT` hover was the outlier: 37 lines, about 17 KiB of
payload, on every `BT` token of every example. `capHoverInfo` in `scripts/twoslash-config.mjs`, wired as
`rendererRich.processHoverInfo` in `source.config.ts`, runs Shiki's own `defaultHoverInfoProcessor` (hence the direct
`@shikijs/twoslash` devDependency) and then cuts any type over `HOVER_MAX_LINES` (12) lines to its first 12 plus a
`// ... N more lines, truncated` line. A type only one line over is left whole. JSDoc and tags below the type are
untouched, and the hover token count does not change. Only `BT` hits the cap today (358 hovers site-wide; the next
longest type is 13 lines). A `// ^?` callout goes through the same hook, so it is capped too (no doc uses one today).
The cap's cleanup must match the renderer's, so `renovate.json` groups `@shikijs/twoslash` with `fumadocs-twoslash`;
bump them together.

JSDoc `{@link X}`, `{@linkcode X}` and `{@linkplain X}` (BT-920, BT-927): TypeScript returns each link as separate
display parts and twoslash joins them with `\n`, so a popup's docs read `before \n{@link \nX \n}\n after` and
fumadocs-twoslash's `{@link}` strip leaves a blank line, which splits the sentence into paragraphs.
`createLinkJoiningTwoslasher` (`scripts/twoslash-config.mjs`, passed as `twoslasher` in `source.config.ts`) wraps
`createTwoslasher` and rejoins each link (all three kinds) onto one line and rewrites `{@linkcode}` and `{@linkplain}`
to `{@link}` in docs and tag text, since fumadocs-twoslash strips only `{@link}` (BT-931). It replaces
fumadocs-twoslash's own instance, so it repeats only that instance's `vfsRoot` and `moduleResolution`, and leaves its
`tsModule` and `tsLibDirectory` to twoslash's defaults; compare against fumadocs-twoslash's `lazyInstance` on a bump.
Only the options passed to `createLinkJoiningTwoslasher` apply to the instance; `twoslashOptions` in `source.config.ts`
is no longer read by it. Tag text (`@param` and the like) needs no rejoin: twoslash joins its parts with an empty
string.

Measured on one build before and after (BT-902, 2026-12-08, uncompressed HTML / gzip):

| Page | Before | After |
| --- | --- | --- |
| api/palette | 1128 / 80 KiB | 842 / 71 KiB |
| api/rendering | 2319 / 132 KiB | 1503 / 107 KiB |
| api/audio | 1930 / 114 KiB | 1278 / 90 KiB |
| guides/input | 2433 / 135 KiB | 1454 / 105 KiB |
| api/core | 1717 / 146 KiB | 1268 / 129 KiB |

All docs HTML went from 36.6 to 31.8 MiB, and the Worker upload from 44.24 to 33.09 MiB. DOM element counts did not
move: most elements on these pages are Shiki token spans and tables, not Twoslash. The cap still matters with packed
popups, since it also keeps a popup readable.

### The gate

`isTwoslashEnabled()` in `scripts/twoslash-config.mjs` decides whether the transformer runs. Absent an override it
mirrors `getDefaultAdapter()` in `waku/dist/lib/utils/config.js` exactly - true for `CLOUDFLARE` **or** `WORKERS_CI`,
read for plain truthiness, so `CLOUDFLARE=0` counts as on. That asymmetry is deliberate: the contract is "Twoslash runs
iff Waku selected its Cloudflare adapter", and checking only `CLOUDFLARE` is what let a Cloudflare Workers Builds run
ship the site with every popup missing, silently, because `throws: false` degrades rather than errors (BT-188).
`BLIT386_TWOSLASH` is the human escape hatch and gets human semantics: set it to force Twoslash on in dev, or to
`0`/`false`/`off`/`no` to force it off during a build for a faster loop. `NODE_ENV` is not a usable signal because
`source.config.ts` is evaluated by the fumadocs-mdx Vite plugin before Vite writes `NODE_ENV=production`.

Keep the check in `twoslash-config.mjs`; do not re-inline an env read into `source.config.ts`.
`scripts/__tests__/twoslash-enabled.test.mjs` pins every case, including the `package.json` copies of the env-var names
\- the only copies that live outside TypeScript.

### Dev mode and its real cost (measured 2026-08-21, M4 Max / 64 GB, Node 26.7.0)

`pnpm run dev:twoslash` turns popups on locally. It is **not** the default, and it carries `--max-old-space-size=8192`,
because dev-mode Twoslash is genuinely expensive - though not for the reason this file asserted until BT-188 measured
it.

**The language service is cheap.** `fumadocs-twoslash` memoizes the twoslasher in a module-level `cachedInstance`, and
`twoslash` caches the virtual TS environment keyed on a hash of the compiler options - every block here uses the same
options, so exactly **one** language service serves the whole process, not one per MDX file. Replaying all 155 blocks
(the count at the time) through it peaks at **318 MB RSS / 120 MB heap** in 4.0 s, p50 8 ms per block, and the heap is
flat: three full sweeps end at 318, 322, 323 MB. Dev is lazier still - with `async: true` the eager pass reads
frontmatter only, so Twoslash runs per page you actually open. `blit386.d.ts` was **288,348 bytes** at the time, not the
~192 KB previously claimed here.

**The rendered payload is what costs.** These numbers predate packed popups (#1312) and were not measured again. A
twoslashed page serves **~6.8 MB of HTML against ~0.6 MB plain** (`api/audio` carries 215 hover tokens), and the dev
server retains roughly **2 GB of RSS per distinct page visited**, monotonically. The OOM stack tops out in
`JsonStringify`/`ApplyReplacerFunction` - RSC payload serialization - not in TypeScript. So the growth is unbounded in
pages browsed and no fixed heap fixes a full sweep: the 4 GB default dies after 2 pages, 8 GB after 4.

**What that means in practice.** Editing one page is fine and is the workflow the script is for: first load of
`api/audio` takes 5.3 s and settles at ~4.7 GB, then five edit-and-reload cycles hold at 2.7 s and plateau around 5.9 GB
with all 215 popups intact. **Browsing the whole docs section under `dev:twoslash` will OOM.** Restart the server if you
need to move on to another heavy page. For a faithful full-site preview use `pnpm run build && pnpm run start`, which is
single-shot and streams to disk.

Two options measured and rejected, so nobody re-tries them: `fsCache: false` is worse on both axes (353 MB peak, p50 18
ms), and `cache: false` - a fresh environment per block - costs 388 MB and 31 s for a 24x latency regression. Both are
already-correct defaults. Per-block opt-in was also considered and does not apply: every Twoslash block lives in the
generated mirror owned by `packages/blit386/docs/`, so a dev-only fence marker would have to ship into the published
engine docs - and lazy dev compilation already gives per-page opt-in for free.

## Dependency pins

`react-server-dom-webpack` stays on a `~19.2` range: `react` and `react-dom` are exact pins on 19.2, `waku` beta.6
declares `~19.2.4` as its peer, and a caret range lets a lockfile refresh pull 19.3, which requires React 19.3.

`fumapress` and `waku` are the only dependencies here pinned to an exact version instead of a caret range. That is
deliberate and must stay: **`fumapress` declares `waku` as an exact-version peer dependency, not a range**, so a caret
on either side lets pnpm resolve a pair the framework does not support.

Every row is an exact pin, not a range - including the prerelease ones, so "beta.8 or newer" is never satisfied by
beta.9. Verified against the registry on 2026-08-08; `npm view fumapress@0.7.3 peerDependencies.waku` is the check -
swap the version to re-verify any other row.

| fumapress | required `waku` peer |
| --- | --- |
| 0.6.2 | `1.0.0-beta.3` |
| 0.6.3 - 0.7.3 | `1.0.0-beta.6` |
| 1.0.0-beta.1 | `1.0.0-beta.8` |
| 1.0.0-beta.2 | `1.0.0-beta.8` |

`1.0.0-beta.1` and `1.0.0-beta.2` are the only 1.0.0 prereleases published so far (there is no `beta.0`); a later beta
may pin a different waku, so re-check rather than assuming the pattern holds.

The current pair is `fumapress@0.7.3` + `waku@1.0.0-beta.6` (BT-455) - the newest peer-correct combination on the 0.x
line. Both packages share one Renovate group for the same reason; do not split them back apart, or Renovate proposes a
fumapress bump and a waku bump as two PRs, neither installable on its own.

**Do not move `waku` past beta.6 while `fumapress` is on 0.7.x.** waku beta.8 is sanctioned only by `fumapress` 1.0.0
beta.1 or beta.2, and nothing published sanctions beta.9 at all. That release is a rewrite rather than a bump: it
renames `ServerPlugin` to `PressPlugin` and `ConfigContext` to `AppShape`, and moves layouts onto the config object. All
eight local plugins (seven in `src/`, one inline in `press.config.tsx`) plus every `createDocsLayoutPage` and
`createRootLayout` call in `press.config.tsx` would need reworking.

Two behavioral changes came in with 0.7.x and are already absorbed. Takumi went v1 to v2 (0.7.2), which re-tuned the
WebP encoder - OG cards are roughly 55% smaller with pixel-identical output, so **file size is not a validity signal
across that boundary; check geometry (1200x630) instead**. Base UI replaced Radix (0.7.0), which is why `waku.config.ts`
no longer carries an `optimizeDeps.include` workaround for `use-sync-external-store`: the 0.7.0 Vite plugin auto-detects
those CJS deps, and the twoslash popups are now Base UI triggers.

Revisit trigger: when `fumapress` 1.0.0 goes stable.

A framework bump now has a partial safety net. `pnpm run test:unit` (BT-440) covers the plugin logic itself - `/mcp`
`tools/list` and `search_docs` ranking, `Accept: text/markdown` negotiation and the `ASSETS` fall-through, the
`/feed.xml` document, and the `next`-channel headers - so a rename or signature change in the `ServerPlugin` contract
turns those red rather than silently degrading production. That is the largest part of what used to be a manual diff.

It is not the whole of it. The suite calls the plugins directly with doubles, so it cannot see anything that lives in
the wiring or the build, and these still need a real build diffed against a baseline captured on the old pins:

- per-page `twoslash-hover` counts (the transformer only runs when `isTwoslashEnabled()` is true, and `throws: false`
  degrades a failing block silently)
- `dist/server/wrangler.json` assertions - `run_worker_first`, `nodejs_compat`, `vars.BLIT386_CHANNEL`
- the plugin chain order in `press.config.tsx`, which the unit tests do not construct
- OG card geometry (1200x630), and the layout and RSC surface generally

A green typecheck still proves almost nothing here.

## Markdown for Agents

`markdownNegotiationPlugin` serves a canonical doc URL as markdown when the request carries `Accept: text/markdown`
(`Content-Type: text/markdown; charset=utf-8` plus an estimated `x-markdown-tokens` header); browsers still get HTML.
The output matches the `*.md` variants from the llms.txt plugin, whose `autoRedirect` is disabled so we return a direct
200 rather than a 302.

This requires `run_worker_first: true` on the assets config. Cloudflare otherwise serves pre-rendered static HTML before
the Worker runs and matches assets by path alone, ignoring `Accept`, so the Worker would never see canonical doc
requests. With the Worker first, the plugin re-implements assets-first by forwarding non-negotiated requests to the
`ASSETS` binding. Waku regenerates `dist/server/wrangler.json` on every build, so `scripts/patch-wrangler.mjs` injects
`run_worker_first` there; the root `wrangler.jsonc` carries it too, so a bare `wrangler dev` matches the deploy.
Cloudflare's managed "Markdown for Agents" feature is not used - it needs Pro+ and only rewrites origin HTML on proxied
zones, not Worker-rendered responses.

**Non-GET/HEAD requests are refused, not rendered** (BT-587). `markdownNegotiationPlugin` only forwards GET and HEAD to
`ASSETS`, so a `POST /docs/api/rendering` used to fall through to Waku and render the whole page on demand (2.2 MB, 100+
ms against 5 ms static; costlier since BT-586 stripped the prerendered payloads). `methodGuardPlugin` is registered
**last** in the `press.config.tsx` chain and answers every non-GET/HEAD request that reaches it with `405` and
`Allow: GET, HEAD`. Last, rather than an `/mcp` exception beside the method check, so a future POST route works once its
plugin is registered, with no path list to forget. `POST /mcp` is claimed by `mcpServerPlugin` before the guard.
`OPTIONS` gets the same 405, as nothing needs a preflight: the demos site's cross-origin `POST /bt/event` is a simple
`text/plain` request, and Claude Code and Cursor are not browsers. Do not register a plugin after `methodGuardPlugin`.

## MCP server

A JSON-RPC 2.0 endpoint at `/mcp` (streamable-HTTP, no auth), with three tools: `search_docs`, `get_doc_page` (one
page's full markdown, looked up by site path or URL in the same cached corpus - never a fetch), and `get_docs_summary`
(which returns `/llms.txt`). Every URL the server itself hands out (search results, a page's `Source` line, `llms.txt`
links) is absolute, resolved against the request's own origin so a preview deployment links to its own pages. Page
bodies are returned verbatim - rewriting links in them safely would mean parsing markdown in the Worker - and their
site-relative links work in `get_doc_page` as written. `search_docs` scans loader pages in-process, matching word
prefixes (camelCase humps count as word starts) with stopwords dropped, and ranks by distinct query terms matched, then
title and description hits, then log-damped body counts (BT-556). A term under three characters matches only a whole
word, so `ui` finds `UI` and `ui.button` but not `uint`; two-letter function words (`do`, `in`, `to`) are stopwords
rather than a length cutoff, which used to drop real terms like `UI` and `2D` (BT-585). It deliberately does **not**
build a FlexSearch index in-process - that exceeds the Worker CPU limit (error 1102), the same reason site search runs
in static mode.

Input is bounded (BT-614): a POST to `/mcp` with no `content-length` gets `411`, and one over 64 KiB (`MAX_BODY_BYTES`)
gets `413`, both before parsing and with a `-32600` body. A `search_docs` query over 256 characters (`MAX_QUERY_LENGTH`)
gets `-32602`. A message with no `id` is a notification and gets a bare `202` (BT-631); `GET /mcp` gets `405` with
`Allow: POST`. Scoring cost is linear in query length, and the Waku adapter's own body limit is 100 MB. The envelope is
checked too (BT-772): a message without `jsonrpc: "2.0"`, or with an `id` that is not a string, number or null, gets
`-32600` with `id: null`; `tools/call` `arguments` must be absent or a plain object (`null` gets `-32602`, never a 500);
an unknown tool gets `-32602`, as the MCP tools spec asks.

The Build a Game pages (see Build a Game pages) are ordinary loader pages, so `search_docs` and `get_doc_page` serve
them with no special case: that is how an agent with only this connector and no scaffolded project reaches the starter
project and the kit guides (BT-557). `get_doc_page` is a lookup key, never a fetch - it accepts a bare site path or an
absolute URL on the request's own origin or `https://blit386.dev`, strips the query, fragment, trailing slash, and `.md`
suffix, and rejects any other host before looking anything up.

`public/.well-known/mcp/server-card.json` has a downstream copy. `@blit386/kit` generates the same server name and URL
into every scaffolded game, one config file per assistant (the path is `AGENT_SPECS[kind].mcpConfig` in
`packages/kit/src/ownership.ts`), and cannot import across the package boundary, so the values are duplicated in
`packages/kit/src/adapters/shared.ts`. Renaming the server or moving the endpoint means editing both;
`packages/kit/test/mcp-config.test.mjs` compares them and fails when they disagree.

## Blog media

Short screen captures are self-hosted, not embedded from a video platform.
`pnpm run encode:video -- <input> --out <dir>` produces the three files `VideoEmbed` expects: `<name>.av1.mp4`,
`<name>.h264.mp4`, and a lossless `<name>.webp` poster. The encoder is tuned for flat pixel art - AV1 `scm=1`
screen-content mode, x264 `-tune animation`, and a crop rather than a scale to reach even dimensions, so nothing is
resampled. Audio is stripped. Both codec levels are pinned so the `codecs=` strings in `src/components/video-embed.tsx`
stay exact; `scripts/__tests__/encode-video.test.mjs` guards that and the file-suffix contract.

Output goes under `public/media/<section>/<post-slug>/` (for example `public/media/blog/hot-reload-release-1-4-0/`). The
`/media/` prefix is deliberate: `public/_headers` serves `/media/*` with a one-year immutable `Cache-Control`, and a
`/blog/*` rule would also have matched the post HTML routes. The post-slug path segment is the cache key - a new post
gets a new directory, never a new file added to an existing one. Raw `.mov` sources stay local (`captures/` is
gitignored) and this package has no Git LFS.

Three `_headers` entries exist for this and must not be tightened back: `media-src 'self'` in the CSP (it was `'none'`,
which blocks all playback), plus `autoplay=(self)` and `fullscreen=(self)` in `Permissions-Policy`. Clips autoplay muted
and loop, but `controls` is always rendered - a loop over five seconds needs a pause affordance (WCAG 2.2.2). An inline
script beside the element cancels autoplay under `prefers-reduced-motion: reduce`, since CSS cannot and a client
component could only act after hydration.

Keep clips short; treat a few megabytes as the ceiling. A direct `ASSETS`-binding response does **not** honor Range
requests - verified against both `pnpm run start` and production, where a `Range:` GET returns `200` with the full body
and no `Accept-Ranges`. That follows from `run_worker_first: true`: the Worker forwards to the `ASSETS` binding, and
that response carries no range support. Once Cloudflare's edge cache holds the object, though, a cache hit may still be
served as `206 Partial Content` for a Range request - that is normal edge-cache behavior independent of what the origin
supports, and not something this package controls. A viewer therefore cannot reliably seek past what has buffered on a
cache miss - a non-issue for a 20-second autoplay loop, a real one for a multi-minute clip. `-movflags +faststart` is
what keeps playback starting early regardless. Cloudflare's per-file static-asset limit is 25 MiB.

## Deploy

`pnpm run build` produces `dist/public/` and `dist/server/`; `pnpm run deploy` runs
`wrangler deploy --config dist/server/wrangler.json --name blit386`. `.github/workflows/deploy.yml` runs two jobs
against this package, both using the org-level `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets, each building
the site itself rather than reusing `ci.yml`'s artifact (a tag-triggered job cannot reuse artifacts from a
push-triggered `ci.yml` run):

- `deploy-website` deploys to the `blit386` Worker (`blit386.dev`) on a release tag push (`x.y.z`, no `v` prefix, no
  prerelease suffix) or a manual `workflow_dispatch`.
- `deploy-website-next` deploys to the `blit386-next` Worker (`next.blit386.dev`) on every push to `main`, no path
  filter. It sets `BLIT386_CHANNEL=next` on the build step, which makes `press.config.tsx` render the unreleased-work
  banner, add `<meta name="robots" content="noindex">`, point canonical/OG/sitemap URLs at `next.blit386.dev` instead of
  production, and load the homepage example games from `next.demos.blit386.dev` - all baked into the static HTML once
  during the build (`process.env.BLIT386_CHANNEL`, Node context). `src/channel-headers.ts` sets `X-Robots-Tag: noindex`
  and serves a disallow-all `robots.txt` the same way, but reads `c.env.BLIT386_CHANNEL` at **request time** instead:
  that module's top level re-runs inside the deployed Worker on every cold start (to rebuild the Fumapress plugin list),
  where the CI build step's shell env is gone and the channel arrives only as a Worker var. `scripts/patch-wrangler.mjs`
  injects `vars.BLIT386_CHANNEL: 'next'` into `dist/server/wrangler.json` for exactly this reason. Under `nodejs_compat`
  `workerd` also copies that var into `process.env` (which is why the request-time `/feed.xml` links to
  `next.blit386.dev`), but `c.env` is the binding itself and `channel-headers.test.ts` pins that it wins.

The Worker is named `blit386` (custom domain `blit386.dev`); the preview Worker is `blit386-next` (custom domain
`next.blit386.dev`). The config actually deployed is `dist/server/wrangler.json`, regenerated by Waku on every build and
then patched by `scripts/patch-wrangler.mjs`. Waku builds it from the root `wrangler.jsonc`, reading only `name`,
`compatibility_date`, and `compatibility_flags` (and writing a default root copy when the file is missing, so it cannot
be deleted). The root file's other keys mirror the patched config so a bare `wrangler dev` after a build serves the real
Worker; `scripts/__tests__/root-wrangler-parity.test.mjs` fails when the two drift. Its `"name": "blit386"` never
reaches Cloudflare - both deploy paths pass `--name` explicitly.

Both Workers run with `observability.enabled: true` (BT-441), so Workers Logs captures every invocation - the only way
to see a runtime error on `blit386.dev`'s `/mcp` JSON-RPC endpoint or the markdown-negotiation path without reproducing
it locally. Same injection story as `run_worker_first`: `scripts/patch-wrangler.mjs` sets it on the generated
`dist/server/wrangler.json`, and the root `wrangler.jsonc` carries it too. Query logs via the Cloudflare dashboard
(Workers & Pages -> `blit386` or `blit386-next` -> Logs) or
`pnpm --filter blit386-website exec wrangler tail <worker-name>` - running through the workspace `exec` invokes the
pinned local `wrangler` devDependency rather than whatever a bare `wrangler` on `PATH` resolves to.

All four `cloudflare/wrangler-action` steps in `.github/workflows/deploy.yml` (`deploy-demos`, `deploy-website`,
`deploy-demos-next`, `deploy-website-next`) pin the same `wranglerVersion` and set the same `packageManager: pnpm`, even
though only the two `deploy-website*` jobs strictly need the version pinned - so a deploy always runs the same wrangler
as local `pnpm run deploy` / `pnpm run start`, not whatever `wrangler-action` defaults to. That pin must match this
package's `wrangler` devDependency exactly; a Renovate bump to one without the other silently drifts the two apart.

### Size limits

Cloudflare rejects a deploy on two size limits, and nothing short of `wrangler deploy` used to notice either.
`pnpm run check:deploy-size` (`scripts/check-deploy-size.mjs`) fails first. It runs right after `pnpm run build` in CI's
`build-website` job (not in `preflight`), checks the assets first (an oversized one makes the dry-run itself fail), and
prints each measured size:

| Limit | Cloudflare | Budget the check enforces | Measured 2026-10-08, before BT-586 | After BT-586 | 2026-12-05, before BT-885 | After BT-885 |
| --- | --- | --- | --- | --- | --- | --- |
| Any single file under `dist/public` | 25 MiB per asset | 25 MiB (`MAX_ASSET_BYTES`), warns over 80% | `/api/search` 19.13 MiB | unchanged | `/api/search` 24.54 MiB | `/api/search` 9.30 MiB; largest is now a 12.87 MiB blog video |
| Worker upload (`dist/server`), uncompressed | 64 MiB, all plans | 51 MiB, 80% (`WORKER_BUDGET_BYTES`) | 66.26 MiB, rejected by Cloudflare | 39.22 MiB | 44.20 MiB | 44.21 MiB |

An asset over 80% of the per-asset limit (20 MiB) prints a warning, a GitHub Actions annotation in CI, without failing
the check, so the next squeeze shows up before it blocks a deploy.

The Worker figure is the uncompressed `Total Upload` from `wrangler deploy --dry-run` (no auth needed). That is the
number Cloudflare enforces, and wrangler decides which `dist/server` files count as modules. The per-asset sizes are a
direct walk of `dist/public`. There is no compressed limit any more: Cloudflare
[dropped it on 2026-09-04](https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/),
and wrangler's gzip figure (2.83 MiB after BT-586) is reference only. The check used to gate gzip against an 8 MiB
budget, which is why it stayed green while every `deploy-website-next` run from #715 to BT-586 failed on 64 MiB:
Twoslash output is roughly ten times smaller gzipped.

**The Worker used to carry every page twice** (BT-586). Waku saves a base64 RSC payload of each prerendered page into
`dist/server/__waku_build_metadata.js` (`defineRouter:cachedElements`), 27.2 MiB of the 66.3 with Twoslash on, on top of
the page's compiled MDX module in `dist/server/assets/`. The Worker never serves that copy: `markdownNegotiationPlugin`
answers every page's HTML and its `RSC/` payload from the `ASSETS` binding, and only asset-less paths (`/mcp`, unknown
URLs) reach Waku. So `scripts/patch-wrangler.mjs` (`stripPrerenderedPages`) drops every `slot/page:` entry after the
build, leaving the layout and route-template entries; Waku renders a static slot on a cache miss, so a page that does
reach it still renders. The patch throws if a Waku upgrade changes the file's shape. The MDX modules have to stay:
`core:get-text` reads each page's markdown from them for markdown negotiation and the MCP server's `get_doc_page` and
`search_docs`. They are now the bulk of the Worker. Twoslash popups no longer are: packed (#1312), their content is
about 1.3 MiB, and the whole upload went from 33.12 to 20.96 MiB. Raise a budget only after you have measured what is
growing.
