---
name: release
description:
  'Prepare and run a release covering all three lockstep-versioned packages (blit386, @blit386/kit, create-blit386):
  generate a polished RELEASE.md grouped by package from PR history, then walk the rest of the release lifecycle
  (version bump, changelog, docs coverage, pnpm publish in engine-then-kit-then-scaffolder order, API-history
  regeneration). One shared x.y.z version, one tag series, one GitHub Release.'
---

# Release

One release procedure, because BT-410 moved all three publishable packages to a single lockstep version: one tag series,
one GitHub Release, no separate per-package flow to pick between.

## Usage

```text
/release
```

Covers `blit386`, `@blit386/kit`, and `create-blit386` together. A package name passed as an argument is accepted but
ignored - there is only one release now.

The `RELEASE.md` generation itself (steps 1-9 below) does not modify any `package.json`,
`packages/blit386/src/core/BTAPI.ts`, `packages/create-blit386/src/scaffold.ts`, or any other source file, and does not
create branches, commits, or tags. When the user asks for more than `RELEASE.md` - "do the whole release", "bump the
version", "publish it" - see [After RELEASE.md](#after-releasemd-the-rest-of-the-release) below; that part does touch
other files and publish packages, but only when asked.

All commands below run from the repo root unless a step says otherwise.

### 1. Ask for the new version

Ask the user: "What version are you releasing? (applies to blit386, @blit386/kit, and create-blit386 together, e.g.
1.0.5, 1.1.0, 2.0.0)"

Wait for the answer. Validate it is a valid semver (three dot-separated non-negative integers). If invalid, ask again.
Store the answer as NEW_VERSION (e.g. `1.5.0`).

Remind the user of the semver policy if the choice looks off: **the engine anchors semver**. A breaking change confined
to the scaffolder CLI or to kit content is a `minor`, not a `major` - a major bump means the `blit386` engine's own
public API broke compatibility, nothing else. See `packages/create-blit386/PUBLISHING.md` ("Semver policy") for the full
rule.

Check the answer against the contents before going further: any `feat(api)` commit, or any new `@since NEW_VERSION` tag
in `packages/blit386/src`, means new public engine API, which is a `minor` at least, never a patch. If the user asked
for a patch and the tags say otherwise, stop and raise it. Fixing it late means rewriting the version in every `@since`
/ `@changed` tag, the kit content that says "engine X.Y.Z+", `UNRELEASED_VERSION`, the changelog heading, and the
regenerated `_api-history.json` - `grep -rl` the old version across `packages/` (excluding that generated file, which
`pnpm --filter blit386 run api:history` rewrites), `sed` it, then regenerate. The website copy
(`api-history.generated.json`) is gitignored build output and follows on its own.

### 2. Find the last tag and its UTC timestamp

```bash
LAST_TAG=$(git describe --tags --abbrev=0)
echo $LAST_TAG
```

Get the tag's commit date in UTC:

```bash
TAG_DATE=$(TZ=UTC git log -1 --date=format-local:%Y-%m-%dT%H:%M:%SZ --format=%ad "$LAST_TAG")
echo "Last tag: $LAST_TAG, UTC date: $TAG_DATE"
```

Store `$TAG_DATE` for use in step 3 and `$LAST_TAG` for the changelog URL at the end. This is correct unfiltered now:
one tag series covers the whole repo, so there is no separate per-package "last tag" to reconcile.

### 3. Get all commits since the last tag

```bash
git log $LAST_TAG..HEAD --format="%H %s"
```

Store the list of commit SHAs and subjects. These are the commits the release notes must cover - every package is in
scope, since it is one repo and one release.

### 4. Fetch PRs merged since the last tag

```bash
# 500 is a safe ceiling for a single-maintainer repo; raise if a release ever spans more PRs
gh pr list --state merged --limit 500 \
  --json number,title,body,mergedAt,files | \
  jq --arg tag_date "$TAG_DATE" \
  '[.[] | select(.mergedAt > $tag_date) | select(.title | test("^(feat|chore|fix): release ") | not)]'
```

This returns a JSON array where each element has `.number`, `.title`, `.body`, `.mergedAt`, and `.files` (changed file
paths - needed for step 7's package grouping).

If the list is empty, tell the user there are no PRs since the last tag and stop.

### 5. Identify direct pushes (commits not associated with any PR)

First detect the current repository:

```bash
REPO=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
```

For each commit SHA from step 3, query the GitHub API to find its associated PR:

```bash
gh api repos/$REPO/commits/COMMIT_SHA/pulls \
  --jq '.[0].number // empty'
```

Any commit that returns empty (no associated PR) is a direct push to main. Collect these as a list of `{sha, subject}`
pairs. Exclude merge commits (subjects starting with `Merge `).

### 6. Extract useful content from each PR

For each PR in the list from step 4, build a content object:

- title: the PR title as-is (conventional commit format, e.g. `feat(assets): cap sprite dimensions`)
- number: the PR number
- description: extracted from `.body` as follows:
  1. Cut everything from the first `<!-- This is an auto-generated comment` marker on (a review bot's appended block,
     present on some older PRs). Strip leading/trailing whitespace.
  2. Strip all HTML comments (`<!-- ... -->`), markdown image links (`[![...](...)](...)` patterns), and lines that
     contain only a bare URL.

### 7. Group PRs - first by package, then by topic

**First, assign each PR to exactly one top-level package section**, from its `.files` (step 4):

| Section | A PR belongs here when its changed files are... |
| --- | --- |
| `## Engine (blit386)` | under `packages/blit386/` |
| `## Kit (@blit386/kit)` | under `packages/kit/` |
| `## Scaffolder (create-blit386)` | under `packages/create-blit386/` |
| `## Repo-wide` | only root-level files (`CLAUDE.md`, `.claude/`, `.github/`, root `scripts/*`, root configs) or `packages/demos/` / `packages/website/` |

A PR touching more than one published package's directory goes in each relevant section (cross-cutting changes are real
\- do not force a single "primary" pick). Omit `## Repo-wide` entirely if it would be empty; a PR touching only
`packages/demos/` or `packages/website/` (unpublished, internal) belongs there too since neither ships to npm.

**Within `## Engine (blit386)`**, sub-group by topic using this table (this is presentational grouping carried over from
when RELEASE.md was engine-only - it is not exhaustive, the scope list in `packages/blit386/CLAUDE.md` ("Git scopes") is
longer). Give each non-matching scope its own topic-matched `###` heading instead of forcing it into a generic bucket:

| Group heading | Match pattern |
| --- | --- |
| API Changes | `feat(api)`, `fix(api)`, `refactor(api)`, BREAKING CHANGE in body |
| Asset System | `feat(assets)`, `fix(assets)`, `refactor(assets)`, `chore(assets)` |
| Security | `feat(security)`, `fix(security)`, `ci(security)`, `chore(security)` |
| CI and Tooling | `ci(*)`, `chore(ci)`, `chore(deps)`, `chore` (tool upgrades, config changes) |
| Rendering | `feat(renderer)`, `fix(renderer)`, `refactor(renderer)` |
| Core and Utils | `feat(utils)`, `fix(utils)`, `refactor(utils)`, `feat(core)`, `fix(core)` |
| Tests | `test(*)` |
| Documentation | `docs(*)` |
| Examples | `feat(examples)`, `fix(examples)` |

**Within `## Kit (@blit386/kit)`, `## Scaffolder (create-blit386)`, and `## Repo-wide`**, use a single flat bullet list
per section - no topic subheadings. These sections rarely carry enough PR volume per release to need them, and forcing
subheadings onto three PRs is noise, not clarity.

### 8. Write the RELEASE.md narrative

Write `RELEASE.md` at the repo root following this exact structure.

#### Lead paragraph

One to three sentences capturing the theme of this release: what was the main focus, which package(s) changed, what a
user upgrading should know first. Be specific. Name actual things: "`BT` namespace", "the `blit` CLI's `agents sync`
command", "hot-reload template". No marketing fluff. No passive voice.

After drafting the lead paragraph, tighten it: lead with the release's single most important change, cut every hedge and
adverb that does not carry information, and read it aloud once to catch passive voice.

#### Per-section content

For each non-empty section from step 7, write the `##` (or, inside Engine, `###`) heading. Start each section with one
short prose sentence (no more than 20 words) introducing the changes. Then one bullet per PR:

- Write the concrete change, not the commit type. "Bitmap font textures must now use `data:image/png;base64`" not "added
  validation for bitmap fonts".
- Name the actual thing changed: function name, constant name, file type, error class name.
- State user impact: what breaks, what is new, what improves, what is fixed.
- End with the PR number as a bare GitHub auto-link reference: `(#153)`. GitHub renders `#N` as a clickable link to the
  PR - use this format, not a full URL and not a Markdown link.
- Never mention the author.
- For breaking changes, lead the bullet: `Breaking: <description> (#N)`

Do not repeat the commit type prefix (`feat:`, `fix:`) in the bullet text.

#### Direct commits section (if any)

If step 5 found any direct pushes, add a final section:

```markdown
## Direct Commits

Commits pushed directly to main (not via pull request):

- `<short SHA>`: <commit subject>
```

#### Closing line

End with a blank line then:

```
Full Changelog: https://github.com/blit386/blit386/compare/LAST_TAG...NEW_VERSION
```

One compare link, one repo - no separate per-package changelog URLs.

### 9. Report to the user

After writing `RELEASE.md`, report:

- "Wrote `RELEASE.md` covering N PRs across M sections" (and how many direct commits if any)
- "Last tag: LAST_TAG - New version: NEW_VERSION"
- "Review, edit as needed, then delete RELEASE.md after you paste it into GitHub Releases."
- "To bump all three packages' versions, do that manually or I can do it if you ask."

### After RELEASE.md: the rest of the release

`/release` only writes `RELEASE.md` by default. Everything below is manual-on-request, not automatic - walk through it
in this order when the user asks for more, since later steps depend on earlier ones (the API history in particular is
split across the release PR and a post-tag PR, and the wrong split silently mislabels the release).

### Agent guardrails (never skip)

1. **Engine first** - publish `blit386` before `@blit386/kit`, and confirm it with `npm view blit386 version` before
   publishing the kit if kit `content/` documents new engine API (`packages/create-blit386/PUBLISHING.md`, "Release
   order: engine first").
2. Always `pnpm publish`, never `npm publish` for the kit and scaffolder - only pnpm rewrites `workspace:*` to a real
   version number.
3. Publish `@blit386/kit` before `create-blit386`.
4. Versions are permanent and lockstep - all three packages share one `x.y.z`. Bump with `pnpm run bump -- 1.5.0` from
   the repo root (replace `1.5.0` with the target version; the script lives at `scripts/bump-lockstep.mjs` and writes
   `packages/blit386/package.json`, `packages/blit386/src/core/BTAPI.ts`, `packages/kit/package.json` (including its
   derived `blit386.engineRange`), `packages/create-blit386/package.json`, and
   `packages/create-blit386/src/scaffold.ts`'s derived `BLIT386_RANGE`, and the exact jsDelivr pins in
   `packages/blit386/docs/guide-single-file.md` and the chat prompt `packages/website/public/prompt.txt`, all in one
   pass). Never suggest separate per-package `npm version` commands, and never bias toward patch or minor - choose
   SemVer from the pre-bump checklist in `PUBLISHING.md`, anchored to the engine (see guardrail 8).
5. Release tags carry no `v` prefix (`1.5.0`, not `v1.5.0`). One tag per release - there is exactly one series now.
6. Publishing is manual-only - no CI publish workflow, no `NPM_TOKEN`. Do not suggest re-adding either.
7. Every release publishes all three packages, even ones with no changes since the last release. Do not add
   skip-unchanged-package logic - that reintroduces the version drift lockstep exists to remove.
8. **The engine anchors semver.** A breaking change confined to the CLI or kit content is absorbed as a minor; only an
   engine-breaking change justifies a major. See `PUBLISHING.md` "Semver policy".

### How to run the release

1. Bump: `pnpm run bump -- X.Y.Z --dry-run` then `pnpm run bump -- X.Y.Z` from the repo root. Confirm the dry-run output
   lists all three `package.json` files, the engine's version constants, `engineRange`, `BLIT386_RANGE`, and both
   jsDelivr pins, then run `pnpm run bump:check` - it must report `Lockstep is in step at X.Y.Z.`
2. Mark the changelog as released (below), verify docs coverage (below), and move `UNRELEASED_VERSION` and regenerate
   `docs/_api-history.json` (below).
3. Land the bump through a PR: `main` is protected - branch, PR, wait for checks, merge (`gh pr merge --merge`; squash
   merging is disabled on the repository).
4. From the merged `main` commit: publish the engine (`cd packages/blit386 && pnpm run release`, which builds then
   `pnpm publish`), confirm `npm view blit386 version`, then follow `packages/create-blit386/PUBLISHING.md` steps 4-8
   exactly (kit dry-run -> kit publish -> scaffolder dry-run, confirming `@blit386/kit` resolves to a real version, not
   `workspace:*` -> scaffolder publish -> one tag covering all three -> verify all three on the registry -> smoke test
   -> `gh release create X.Y.Z --title "X.Y.Z" --notes-file RELEASE.md --latest`). Right before the tag, run
   `pnpm --filter blit386-website run check:no-placeholders`: it fails while the homepage placeholder example games
   (`packages/demos/docs/placeholder-examples.md`) are still in `packages/demos/public/examples/`, and both production
   deploys run the same check on the tag, when it is too late to find out. It runs here, not at the bump, because the
   real example games are made from the bumped prompt, so they can only exist once the new version is on npm. If it
   fails, do not tag yet: land the real examples and the placeholder removal on `main`, then tag that merge commit.
   Merge nothing that touches `packages/blit386`, `packages/kit` or `packages/create-blit386` in between, so the tagged
   commit still matches what you published (`PUBLISHING.md` step 5 allows this one exception).
5. Use a plain, unproxied terminal for `pnpm publish` / `pnpm run release` when OTP / auth URLs would be redacted in a
   sandboxed shell.
6. When the release ships migrations or hot-reload / agent changes, include the extra smoke checks and the
   `blit upgrade` / `blit migrate` callout for existing games from `PUBLISHING.md` step 7.
7. Fill in the release date in `packages/blit386/docs/_api-history.json` - see below, only after the tag exists.
8. On a minor or major release, re-test the chat prompt - see below, after the publish (the new pin must be on the CDN).

#### Re-test the chat prompt (minor and major releases)

`packages/website/public/prompt.txt` is the paste-a-prompt text blit386.dev serves at `/prompt.txt` (BT-858). The bump
moves its pin, and the website's `test:scripts` checks every import and `BT.*` name in it against the built engine, but
neither shows that a model still writes a working game from it. Once the release is on npm:

1. **Proxy test.** Give a small model (Claude Haiku as a subagent told to use no tools) only the prompt, with the idea
   line replaced by a game idea it has not seen before. Save its HTML, serve it from a local static server, and play it
   in a browser: it must load, take input and restart with no console errors. Record the run in
   `docs/homepage-research/chat-prompt.md` and keep the file in `docs/homepage-research/haiku-test/`.
2. **Live chat-app test.** Ask the owner to run `docs/homepage-research/live-test-checklist.md` (BT-859) in each chat
   app the homepage names. It needs their accounts, so an agent cannot run it.
3. **Homepage examples.** If the prompt text changed since the examples were made, re-run them with the new text, or
   leave them captioned "made from an earlier version of this prompt" (`docs/homepage-research/homepage-design.md`
   section 4.2).

#### Mark the changelog as released

`packages/blit386/docs/changelog.md` usually already has a `## X.Y.Z - Unreleased` section - features add their own
entries as they merge. Change the heading to `## X.Y.Z - <today's date>`.

Do not assume that section is complete just because it exists. A PR can ship a fully `@since`-tagged feature with
correct API docs and still skip the editorial changelog entry. Cross-check every `{ version: NEW_VERSION, note }` entry
in `docs/_api-history.json`'s `symbols[*].changes` arrays against the changelog section - anything present there but
missing from the changelog is a gap to add.

#### Verify docs coverage

For each new/changed public symbol in this release, grep across `packages/blit386/docs/*.md` (api-core.md, the relevant
guide-*.md, api-browser-support.md, …) to confirm it's actually documented, not just `@since`-tagged. Also check the
root `CLAUDE.md`'s "Where the detail lives" list: a release that adds a new subsystem or notable API surface usually
needs an entry there.

Then check the two downstream packages:

- `packages/kit` and `packages/create-blit386`: grep `packages/kit/content/{docs,rules,skills}/` for anything describing
  the changed API. A default-value flip is the dangerous case - it can make existing skill/doc prose actively wrong, not
  just stale, and won't show up as a missing mention.
- `packages/website`: the docs mirror is gitignored build output, so there is nothing to sync or commit there. Run
  `pnpm run build` in `packages/website` to confirm the site still compiles against the changed engine docs; it
  regenerates the mirror (including `content/docs/build-a-game/`, whose pages name the version they were written for)
  from the sibling packages on disk, so nothing needs pushing first. Commit new engine docs before building - each
  page's `lastModified` comes from `git log`, and the sync fails on a doc with no commit.

#### Move `UNRELEASED_VERSION` and regenerate `docs/_api-history.json` - in the release PR

The release tag triggers the production docs deploy (`deploy.yml`), so the tagged commit must already show this
release's symbols as `"stable"` ("Since X.Y.Z"), not `"unreleased"`. Do this in the release PR, after the bump:

1. In `packages/blit386/scripts/gen-api-history.mjs`, move `UNRELEASED_VERSION` from the version being released to the
   next patch (e.g. `1.5.0` -> `1.5.1`). Its doc comment says the same: bump it in the commit that bumps `package.json`.
2. Run `pnpm --filter blit386 run api:history`.
3. Verify: `pnpm --filter blit386 run api:history:check`, `pnpm --filter blit386 run api:since:check`,
   `pnpm --filter blit386 run test:api-history`.

The expected output: `packageVersion` is the new version, `unreleasedVersion` the next patch, every symbol from this
release `"stable"`, and `versions["X.Y.Z"]` still `null`, because no tag exists yet to date it. Run it in a checkout
with every tag fetched, or the earlier versions' dates regenerate as `null` too
(`.claude/rules/environment-gotchas.md`).

The mistake to avoid is skipping step 1. With `UNRELEASED_VERSION` still equal to the version in `package.json`, every
symbol from this release stays `"unreleased"` (`deriveStatus` in the generator), and the production deploy the tag
triggers labels the whole release as unreleased until a follow-up PR lands. Nothing fails loudly.

#### Fill in the release date - after the tag exists

The only API-history step left once the tag from "How to run the release" step 4 is pushed:

1. On a branch from the merged `main`, run `pnpm --filter blit386 run api:history`. The only diff should be
   `"X.Y.Z": null` becoming the tagged commit's date. If this release's symbols still read `"unreleased"`, the release
   PR missed the step above: move `UNRELEASED_VERSION` now and regenerate again in this PR.
2. Run the same three checks.
3. `main` is protected - branch, PR, merge (`gh pr merge --merge`).

### Troubleshooting

See Troubleshooting in `packages/create-blit386/PUBLISHING.md` (OTP/auth, propagation lag, dirty-tree publish refusal,
scope publish errors).

### Report to the user

After a successful release:

- Published versions for `blit386`, `@blit386/kit`, and `create-blit386` (should be identical)
- Confirmation of the engine-first order: engine published and verified live before the kit
- Confirmation `pnpm run bump:check` passed after the bump (it verifies the `engineRange` / `BLIT386_RANGE` derivation)
- Confirmation the release tag (no `v` prefix) is pushed and points at the merged `main` commit, and that the GitHub
  Release is published with `--latest`
- Whether the tag also triggered the docs/demos production deploy (`deploy.yml`) and whether it succeeded
- Whether release notes mentioned `blit upgrade` / `blit migrate` for existing games
- Whether `docs/_api-history.json` got its release date after the tag
