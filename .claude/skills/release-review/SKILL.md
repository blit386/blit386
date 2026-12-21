---
name: release-review
description:
  'Reconcile a release punch-list issue on GitHub with what the repo and the milestone actually say, before running
  /release. Use when a release is close and the punch-list ticket needs to be trusted again: stale checkboxes, scope
  that moved milestone, counts that have drifted, issues on the milestone the ticket never mentions, and open PRs that
  still have to land.'
---

# Release Review

A release punch list is written once and read months later. Between those two moments the scope moves, features land
without anyone ticking a box, issues get pushed to the next milestone, and stated counts go stale. This skill makes the
ticket trustworthy again so `/release` can be run against it.

Needs an authenticated `gh`. Issues and milestones live on GitHub, in `blit386/blit386`. They are public: write nothing
into the ticket that should stay private, and take only what `vancura` wrote as a decision.

## Usage

```text
/release-review 1234
```

With no argument, resolve the milestone before the ticket. List them with
`gh api repos/blit386/blit386/milestones --jq '.[] | [.number, .title]'` and pick the one whose version matches the
release being prepared - do not assume the highest number and do not assume the most recently created. Then run
`gh issue list -R blit386/blit386 --milestone <version> --state all --limit 200 --json number,title,state,stateReason`
and pick the issue titled `Release engine <version>`.

Show the user both the milestone you selected and the ticket you matched, and get confirmation before editing anything.

## What this skill does not do

`/release` already owns the repo-facing half, and reimplementing it is the main way this skill goes wrong:

| Job | Owner |
| --- | --- |
| Merged-PR inventory since the last tag, grouped by package | `/release` steps 2-7 |
| Direct pushes to `main` with no associated PR | `/release` step 5 |
| Per-symbol docs coverage across engine docs, kit content, website mirror | `/release`, "Verify docs coverage" |
| Changelog cross-checked against `_api-history.json` | `/release`, "Mark the changelog as released" |
| Bump, publish, tag, API-history regeneration | `/release`, "After RELEASE.md" |

This skill covers what `/release` never looks at: the GitHub issues, and the agent-facing files under `.claude/rules/`.

## 1. Get the inventory from `/release`, do not re-derive it

Read `.claude/skills/release/SKILL.md` and follow its steps 2 through 7 - last tag, commits since, merged PRs with their
changed files, direct pushes, per-package grouping. Answer its step 1 version question with the milestone's version.

Those steps are read-only inventory, and running them from here must stay that way. The allowed set is `git describe`,
`git log`, `git rev-list`, `gh pr list`, `gh repo view`, and `gh api repos/<repo>/commits/<sha>/pulls`, plus local
parsing of what they return. Run nothing outside it. If a step in that range has grown a command that writes a file,
creates a branch, or publishes anything, stop and report it instead of running it - a review must not mutate what it is
reviewing.

**Stop before step 8.** Writing `RELEASE.md` belongs to the release, not to the review. What you want is the grouped PR
list and the direct-push list as data.

## 2. Reconcile the ticket against the issues

Pull every issue identifier the ticket mentions, plus every issue on the release milestone, and compare. Each row below
produced a real finding the last time this ran:

| Check | What it looks like |
| --- | --- |
| Scope that moved milestone | The ticket lists a ticket as shipping; that ticket now sits on the next milestone |
| Checkbox versus state | Unchecked boxes for issues that are closed, and "in progress" annotations long out of date |
| Milestone issues the ticket omits | Open issues on the milestone named nowhere in the punch list |
| State contradicting shipped code | An open issue whose code is on `main` - check the source, not the ticket |
| Wrong-state issues on the milestone | Issues closed as duplicate or not planned still counting toward the burn-down |

For scope that moved, do not simply delete it. Move it into the ticket's deferred section with the date and a sentence
on what its absence means for this release - a release that quietly loses a feature is worse than one that records why.

## 3. Reconcile the ticket against the repo

Every number and file path a punch list states is a claim with a shelf life. Verify each one and rewrite it with the
date you checked:

- Symbol counts: `unreleased` entries in `packages/blit386/docs/_api-history.json`
- Commit count between the last tag and `main`
- Pre-bump values the bump script rewrites: `BTAPI.VERSION_MAJOR` / `MINOR` / `PATCH`, kit `blit386.engineRange`,
  `scaffold.ts`'s `BLIT386_RANGE`
- Named files: confirm each path exists and holds what the ticket says. A doc item can be satisfied in a different file
  than the one named - when it is, say so explicitly, or the next reader duplicates the content into the named file

## 4. The blind spots

Three classes of problem sit outside both `/release` and the ticket's own checklist:

- **Agent-facing rules.** `/release` greps `docs/*.md` and kit content, never `packages/*/.claude/rules/`. Rules that
  enumerate the public surface by name go stale silently, and a stale enumeration is worse than an absent one: the next
  session reads a complete-looking list and concludes a real symbol is not public. Check every rule that names API.
- **Open PRs that must land.** `/release` only sees merged PRs. An open PR that changes behavior on an existing public
  method belongs to this release, not the next one. List them in the ticket with the reason they gate the bump.
- **Closed-but-not-merged PRs.** A gate phrased as "resolve or merge open PR #N" is satisfied when that PR is closed as
  superseded. Check the state of every PR the ticket names rather than assuming it is still open.

## 5. Patch the ticket

Edit the current text, never a copy from memory - see mechanics below.

Four rules:

1. **Never tick a box you did not verify.** A wrongly ticked box is worse than a stale unchecked one.
2. **Never delete a decision record.** Counts and checkboxes are derivable and safe to rewrite. "Deferred deliberately
   because it is a catalog, not a commitment" is not derivable and must survive.
3. **Date every verification you write in.** "Re-verified 2026-08-10" tells the next reader how much to trust it.
4. **Report milestone and state corrections, do not apply them.** Moving another issue's milestone is the user's call.

## 6. Report

Lead with what is genuinely still open - that is the answer the user wants. Then the corrections you made, then the
milestone and state fixes you are recommending but did not apply. If the review found work worth its own issue, file it
with the `issue` skill rather than burying it in a checkbox.

## GitHub and git mechanics that bite

- `gh issue edit --body-file` replaces the whole body. Fetch it fresh with
  `gh issue view <number> --json body --jq .body` into a scratchpad file, edit that file, diff it against the fetched
  copy, then send it.
- Read the issue again after saving, and check the sections you touched, the checkbox states, and that the decision
  records survived.
- A bare `#1234` in an issue body becomes a link that shows the title and state, and a task-list item with one shows
  whether it is closed. Inside a code block it stays plain text.
- `git show --name-only --format=` prints no file names, and `git diff-tree -m --first-parent <sha>` over-reports on a
  merge commit - on one of this repo's merges it returned three files, a lockfile and two `package.json`s, that the
  first-parent diff does not contain. Use `git diff-tree --no-commit-id --name-only -r <sha>^1 <sha>`, which compares
  the commit against its first parent and is correct for both squash commits and merges.
