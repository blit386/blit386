import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatDriftBody,
    main,
    reportDrift,
    TRACKING_ISSUE_LABEL,
    TRACKING_ISSUE_TITLE,
} from './report-kit-docs-drift.mjs';

const REPORT = {
    drift: true,
    engineVersion: '1.6.0',
    docsReviewedAt: '1.5.0',
    dueDocs: [{ docFile: 'content/docs/random.md', pages: ['api/random'] }],
};

describe('formatDriftBody', () => {
    it('names the engine version, the marker version, and every due doc', () => {
        const body = formatDriftBody(REPORT);
        assert.match(body, /1\.6\.0/u);
        assert.match(body, /1\.5\.0/u);
        assert.match(body, /content\/docs\/random\.md/u);
        assert.match(body, /api\/random/u);
    });
});

describe('reportDrift', () => {
    /** Runs reportDrift against a fake `gh` that lists `open`, and returns the calls it got. */
    function run(open) {
        const calls = [];
        const gh = (args, input) => {
            calls.push({ args, input });
            return args[1] === 'list' ? JSON.stringify(open) : 'https://github.com/o/r/issues/9\n';
        };
        reportDrift({ report: REPORT, gh, log: () => {} });
        return calls;
    }

    it('creates a labeled issue when no tracking issue is open', () => {
        const [list, write, ...rest] = run([{ number: 4, title: 'another kit issue' }]);
        assert.ok(list.args.includes(TRACKING_ISSUE_LABEL), 'only labeled issues count as the tracking issue');
        assert.deepEqual(write.args.slice(0, 2), ['issue', 'create']);
        assert.ok(write.args.includes(TRACKING_ISSUE_TITLE));
        assert.ok(write.args.includes(TRACKING_ISSUE_LABEL));
        assert.equal(write.input, formatDriftBody(REPORT));
        assert.equal(rest.length, 0);
    });

    it('rewrites the open tracking issue instead of filing a duplicate', () => {
        const [, write, ...rest] = run([{ number: 7, title: TRACKING_ISSUE_TITLE }]);
        assert.deepEqual(write.args.slice(0, 3), ['issue', 'edit', '7']);
        assert.equal(write.input, formatDriftBody(REPORT));
        assert.equal(rest.length, 0);
    });
});

describe('main exit codes', () => {
    const quiet = (run) => {
        const { log, error } = console;
        console.log = () => {};
        console.error = () => {};
        try {
            return run();
        } finally {
            console.log = log;
            console.error = error;
        }
    };
    const boom = () => {
        throw new Error('boom');
    };
    const env = { GH_TOKEN: 't' };

    it('returns 1 when the drift check throws', () => {
        assert.equal(
            quiet(() => main({ env, check: boom })),
            1,
        );
    });

    it('returns 1 when reporting to GitHub throws', () => {
        assert.equal(
            quiet(() => main({ env, check: () => REPORT, report: boom })),
            1,
        );
    });

    it('returns 0 when drift is found and reported', () => {
        assert.equal(
            quiet(() => main({ env, check: () => REPORT, report: () => {} })),
            0,
        );
    });

    it('returns 0 and files nothing when the token is unset', () => {
        assert.equal(
            quiet(() => main({ env: {}, check: () => REPORT, report: boom })),
            0,
        );
    });

    it('returns 0 and files nothing on a clean run', () => {
        assert.equal(
            quiet(() => main({ env, check: () => ({ drift: false, docsReviewedAt: '1.8.0' }), report: boom })),
            0,
        );
    });
});
