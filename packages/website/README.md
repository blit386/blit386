# blit386.dev Documentation Site

Source for [blit386.dev](https://blit386.dev) - the public documentation site for the
[BLIT386](https://github.com/blit386/blit386) palette-first WebGPU engine.

Built with [Fumapress](https://press.fumadocs.dev/), [Waku](https://waku.gg/), and [Fumadocs](https://fumadocs.dev/),
styled with [Tailwind CSS](https://tailwindcss.com) v4, written in TypeScript 6 (strict), and deployed to Cloudflare
Workers.

## What the site does

Beyond rendering MDX, the site ships a few things worth knowing about:

- Full engine API reference and guides, generated from `packages/blit386` (see [Content](#content) below).
- Twoslash type-on-hover popups in TypeScript code blocks (on in production builds; `pnpm run dev:twoslash` enables them
  locally, one page at a time - see [Development](#development) and `CLAUDE.md`, Twoslash).
- An MCP server at `/mcp` (`search_docs`, `get_doc_page`, `get_docs_summary`) so AI assistants can search and read the
  docs, including the Build a Game pages - a starter project plus the kit's guides and skills, for an agent with no
  scaffolded project. Setup instructions live on the site at `/mcp-server`.
- `Accept: text/markdown` content negotiation: any canonical doc URL returns clean markdown to agents that ask for it,
  and `/llms.txt` summarizes the whole site.
- A blog at `/blog` with an RSS feed at `/feed.xml`.
- Showcase and community pages, plus embedded live demos from [demos.blit386.dev](https://demos.blit386.dev).
- Version-history badges on API pages (a "since" badge, an availability table, and a per-page changelog), driven by the
  engine's API history data.
- Client-side search, Open Graph image generation, and a sitemap.

## Prerequisites

- Node.js >= 22.18.0
- pnpm at the `packageManager` version in `package.json` (`corepack enable` recommended)
- This is a package within the `blit386` monorepo; `pnpm install` at the repo root sets up the whole workspace,
  including `packages/blit386` needed to run `sync:docs` - see [Content](#content)

## Development

```bash
pnpm install
pnpm run dev
```

Open the URL printed by Waku (typically `http://localhost:3000`).

Pages with embedded live demos (`DemoEmbed`) load them from the demos dev server in development, at
`http://localhost:5173` (Vite's default port), not from demos.blit386.dev. Start it in a second terminal, or the frames
stay blank:

```bash
pnpm --filter blit386-demos run dev
```

To edit engine docs and see them here as you type, run `pnpm run sync:docs:watch` alongside `pnpm run dev` (see
[Content](#content)).

`pnpm run dev` leaves Twoslash off. To get type-on-hover popups locally, build the engine first and use the opt-in
script - Twoslash resolves its declarations from `packages/blit386/dist`, and because the transformer runs with
`throws: false`, skipping that build degrades every block to plain highlighting **silently**:

```bash
pnpm --filter blit386 run build
pnpm run dev:twoslash
```

It is deliberately not the default: it carries an 8 GB heap and holds for one page at a time, so browsing the whole docs
section under it will run out of memory. `pnpm run build && pnpm run start` is the faithful full-site preview. See
`CLAUDE.md`, Twoslash for the measurements.

## Quality checks

```bash
pnpm run preflight   # typecheck, test, spellcheck, knip, check:well-known-schemas
RTK_DISABLED=1 pnpm run lint   # biome check; plain `pnpm run lint` is mis-rewritten to eslint by the RTK hook
```

`preflight` runs no build. CI's `build-website` job builds the site and then runs `check:deploy-size` (Cloudflare's 25
MiB per-asset and 64 MiB uncompressed Worker limits) and `check:well-known-urls` (boots the built Worker and checks that
every URL the site advertises to agents resolves).

`test` runs two suites: `test:scripts` (`node --test` over `scripts/__tests__/*.test.mjs`) and `test:unit:coverage`
(Vitest over `src/**`, the Worker plugins, with coverage thresholds). Run `test:scripts` or `test:unit` alone, or
`pnpm run test:unit:watch` while working on `src/`.

`typecheck` and `test` regenerate the docs mirror first - see [Content](#content). Markdown link checking is not part of
this gate: `docs:links` is a root-only script (it enumerates every tracked `*.md` / `*.mdx` via `git ls-files`
regardless of the directory it runs in), so run `pnpm run docs:links` from the repo root. CI runs it once in the
`quality-root` job.

## Production build and deploy

```bash
pnpm run build
pnpm run start       # serve the built site locally with wrangler dev
pnpm run deploy      # requires wrangler login or CI secrets
```

CI builds with `CLOUDFLARE=1`. A release tag push (`x.y.z`) or manual `workflow_dispatch` deploys to the production
Cloudflare Worker named `blit386` (custom domain `blit386.dev`); a plain push to `main` instead deploys to the
`blit386-next` preview Worker (`next.blit386.dev`).

### What the deploy needs

- GitHub secrets `CLOUDFLARE_API_TOKEN` (Workers deploy permission) and `CLOUDFLARE_ACCOUNT_ID`, consumed by the
  `deploy-website` and `deploy-website-next` jobs in `.github/workflows/deploy.yml`.
- `dist/server/wrangler.json`: the config actually deployed. Waku regenerates it on every build and
  `scripts/patch-wrangler.mjs` (run by `postbuild`) injects `run_worker_first` and `observability.enabled: true` into
  it, plus `vars.BLIT386_CHANNEL` on the `next` channel, and drops the prerendered page copies Waku embeds in the Worker
  so it stays under Cloudflare's size limit.
- `dist/public/sitemap.xml`: `scripts/patch-sitemap.mjs` (also run by `postbuild`) removes the `noindex` `/blog/tags`
  pages from it and sets `/blog` to priority 0.7, since fumapress lists every router route at priority 1.
- `dist/public/**/*.html`: `scripts/patch-modulepreload.mjs` (the last `postbuild` step) adds `fetchpriority="low"` to
  every `<link rel="modulepreload">`, so a page's CSS loads ahead of its JavaScript.
- The root `wrangler.jsonc` feeds the build: Waku copies its `name`, `compatibility_date`, and `compatibility_flags`
  into `dist/server/wrangler.json`, and writes a default copy if the file is missing. Its other keys match the patched
  deployed config (`scripts/__tests__/root-wrangler-parity.test.mjs`), so a bare `wrangler dev` after a build works. The
  `"name": "blit386"` value still never reaches Cloudflare: both `pnpm run deploy` and CI pass `--name` explicitly.

## Content

Documentation lives in `content/` as MDX files. The public API, guide, performance, and reference pages under
`content/docs/` are generated from the canonical engine docs in [`packages/blit386/docs/`](../blit386/docs), which
remains the single source of truth. `scripts/sync-docs-from-engine.mjs` produces the mirror, which is gitignored build
output - `build`, `typecheck`, `test`, and `dev` regenerate it, so a fresh checkout needs no extra step:

```bash
pnpm run sync:docs         # regenerate content/docs from ../blit386/docs, then the Build a Game pages from ../kit/content
pnpm run sync:docs:watch   # watch packages/blit386/docs and re-sync on every change (run alongside pnpm run dev)
```

The engine docs directory resolves from `ENGINE_DOCS_DIR` and defaults to the sibling package path `../blit386/docs`.
Each page's `lastModified` comes from `git log`, so the sync needs full git history: it fails in a shallow clone (run
`git fetch --unshallow`) and on a source doc that has never been committed.

Never hand-edit a generated page - edit the engine source. The same applies to `src/data/api-history.generated.json`,
which the script copies from `packages/blit386`. See `CLAUDE.md` (Documentation mirror) for the conventions. For
interactive examples, visit [demos.blit386.dev](https://demos.blit386.dev).

Coverage: which docs publish, and their sidebar order, are defined by `packages/blit386/docs/_sitemap.json` - not by
this package's script. Links to engine docs not in the manifest resolve to their GitHub source instead of a site path,
so the mirror never emits a dead `/docs/...` route; each upgrades to a site link automatically once the doc is added.
Expanding coverage means adding an entry to that manifest (in `packages/blit386`) and re-running `pnpm run sync:docs`;
no change to this package's script is needed.

Contributor-only engine docs are intentionally left out of the manifest and stay on GitHub in
[`packages/blit386/docs/`](https://github.com/blit386/blit386/tree/main/packages/blit386/docs):
`developer-experience-guide.md`, `documentation-and-versioning-guide.md`, `tooling.md`, `voice.md`,
`security/security-runbook.md`, `security/dependency-policy.md`, `security/audit-exceptions.md`, and the docs
`README.md`.

## Commit conventions

Commits must be signed off under the Developer Certificate of Origin (`git commit -s`); `.github/workflows/dco.yml`
enforces it on every pull request. Commit messages follow Conventional Commits.

## Credits

- [Departure Mono](https://departuremono.com) by Helena Zhang - font used for headings and UI chrome throughout the
  site, licensed under the [SIL Open Font License](public/fonts/DepartureMono-LICENSE.txt)

## Agent policy

See [`CLAUDE.md`](CLAUDE.md) and [`AGENTS.md`](AGENTS.md) for project and agent conventions.
