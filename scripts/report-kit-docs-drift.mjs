#!/usr/bin/env node
/**
 * Runs `checkKitDocsDrift` and, when drift is found, files a GitHub tracking issue describing which
 * `packages/kit/content/docs/*.md` files should be reviewed, or rewrites the body of the open one.
 *
 * CI-only (`.github/workflows/kit-docs-drift.yml`) - not part of `pnpm run preflight` or any
 * `quality-root` step, since it needs `GH_TOKEN` and the `gh` CLI and makes real network calls.
 * Never a required check on drift: finding drift exits 0, as does an unset `GH_TOKEN` (the report is
 * printed instead), so a standing content-review backlog never shows as a red workflow run - the
 * issue is the only signal. A run that cannot do its job (the drift check throws, e.g. on a missing
 * `_api-history.json`, or a `gh` call fails) exits 1, so a dead reporter is visible.
 *
 * Usage:
 *   GH_TOKEN=... GH_REPO=owner/name node scripts/report-kit-docs-drift.mjs
 */

import { execFileSync } from 'node:child_process';

import { checkKitDocsDrift } from './check-kit-docs-drift.mjs';
import { isMainModule } from './lib/is-main-module.mjs';

/** Only a maintainer can set a label, so an outsider's issue with the same title is never picked up. */
export const TRACKING_ISSUE_LABEL = 'create-blit386';

/** Exact title used to find (and reuse) the open tracking issue instead of filing a new one each run. */
export const TRACKING_ISSUE_TITLE = 'docs(kit): kit docs need review against a newer blit386 release';

/** Without a cap a stalled connection holds the CI runner until the job times out. */
const GH_TIMEOUT_MS = 30_000;

/**
 * @param {string[]} args Arguments for the `gh` CLI, which reads `GH_TOKEN` and `GH_REPO` itself.
 * @param {string} [input] Text for stdin.
 * @returns {string} What `gh` printed.
 */
function runGh(args, input) {
    return execFileSync('gh', args, { encoding: 'utf8', input, timeout: GH_TIMEOUT_MS });
}

/**
 * @param {import('./check-kit-docs-drift.mjs').DriftReport} report
 * @returns {string} Markdown body listing which docs to review and why.
 */
export function formatDriftBody(report) {
    const lines = [
        `blit386 is at **${report.engineVersion}**; \`packages/kit/package.json\`'s \`blit386.docsReviewedAt\` is still` +
            ` **${report.docsReviewedAt}**.`,
        '',
        'These kit docs describe engine API areas that changed since the last review - check them against',
        `\`packages/blit386/docs/changelog.md\` and the affected \`docs/api-*.md\` pages, then bump` +
            ' `docsReviewedAt` once confirmed current:',
        '',
    ];

    for (const { docFile, pages } of report.dueDocs) {
        lines.push(`- \`packages/kit/${docFile}\` - changed: ${pages.join(', ')}`);
    }

    lines.push('', '_The Kit Docs Drift workflow rewrites this text on every run. Put notes in a comment._');

    return lines.join('\n');
}

/**
 * @param {{ report: import('./check-kit-docs-drift.mjs').DriftReport, gh?: typeof runGh, log?: (message: string) => void }} options
 * @returns {void}
 */
export function reportDrift({ report, gh = runGh, log = console.log }) {
    const body = formatDriftBody(report);
    const open = JSON.parse(
        gh([
            'issue',
            'list',
            '--state',
            'open',
            '--label',
            TRACKING_ISSUE_LABEL,
            '--limit',
            '1000',
            '--json',
            'number,title',
        ]),
    );
    const existing = open.find((issue) => issue.title === TRACKING_ISSUE_TITLE);

    if (existing) {
        gh(['issue', 'edit', String(existing.number), '--body-file', '-'], body);
        log(`Updated tracking issue #${existing.number} with the latest drift report.`);
        return;
    }

    const url = gh(
        [
            'issue',
            'create',
            '--title',
            TRACKING_ISSUE_TITLE,
            '--body-file',
            '-',
            '--label',
            TRACKING_ISSUE_LABEL,
            '--label',
            'documentation',
        ],
        body,
    );
    log(`Filed new tracking issue ${url.trim()}.`);
}

/**
 * CLI entry point. Returns 1 only when checking or reporting fails - see file header. Dependencies are
 * injectable so tests can drive every exit path without GitHub or the repo.
 * @param {{ env?: Record<string, string | undefined>, check?: typeof checkKitDocsDrift, report?: typeof reportDrift }} [deps]
 * @returns {number}
 */
export function main({ env = process.env, check = checkKitDocsDrift, report: send = reportDrift } = {}) {
    let report;

    try {
        report = check();
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Failed to check kit docs drift: ${message}`);
        return 1;
    }

    if (!report.drift) {
        console.log(`Kit docs OK (no engine API changes since docsReviewedAt ${report.docsReviewedAt}).`);
        return 0;
    }

    if (!env.GH_TOKEN) {
        console.log('Kit docs drift detected, but GH_TOKEN is not set - not filing an issue.');
        console.log(formatDriftBody(report));
        return 0;
    }

    try {
        send({ report });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Failed to report kit docs drift to GitHub: ${message}`);
        return 1;
    }

    return 0;
}

if (isMainModule(import.meta.url)) {
    process.exitCode = main();
}
