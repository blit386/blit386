/**
 * session-start.cjs, the plain-text bootstrap entry Claude Code, Codex, Gemini CLI and OpenCode run, over
 * bootstrap-core.cjs. Runs with Node alone, so unlike the per-agent command tests it needs no POSIX shell.
 */

import { strict as assert } from 'node:assert';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { hooksDir, runHook } from './hook-harness.mjs';

describe('session-start.cjs', () => {
    const work = mkdtempSync(join(tmpdir(), 'blit-session-start-'));

    after(() => rmSync(work, { recursive: true, force: true }));

    /** A game folder named `name` with the entry and its core under `.claude/hooks/`, and the entry's path. */
    const game = (name) => {
        const root = join(work, name);
        const hooks = join(root, '.claude', 'hooks');

        mkdirSync(hooks, { recursive: true });
        for (const script of ['session-start.cjs', 'bootstrap-core.cjs']) {
            cpSync(join(hooksDir, script), join(hooks, script));
        }

        return { root, entry: join(hooks, 'session-start.cjs') };
    };

    // `node -e` is the one command every shell the bootstrap may run under (sh, cmd.exe) starts the same way.
    const nodeCommand = (script) => `node -e "${script}"`;

    it('opens with a plain title line, which Codex needs, then reports the install', () => {
        const { entry } = game('fresh game');
        const result = runHook(entry, { args: [nodeCommand("console.log('installing')")], input: {} });

        assert.equal(result.status, 0);
        // Codex reads SessionStart output that starts with `[` or `{` as JSON and rejects the whole report.
        assert.match(result.stdout, /^BLIT386 session start\n\[session-start\] Installed dependencies with /);
    });

    it('shows the last lines of a failed install, and still exits 0', () => {
        const { entry } = game('broken');
        const result = runHook(entry, {
            args: [nodeCommand("console.error('registry unreachable');process.exit(1)")],
            input: {},
        });

        assert.equal(result.status, 0);
        assert.match(result.stdout, /failed; continuing without a warmed toolchain\.\nregistry unreachable/);
    });

    it('says nothing when there is nothing to do', () => {
        const { root, entry } = game('ready');
        mkdirSync(join(root, 'node_modules'));

        const result = runHook(entry, { args: ['never-run'], input: {} });

        assert.equal(result.status, 0);
        assert.equal(result.stdout, '');
    });

    it('runs the checkup when the blit command exists only with an extension, as on Windows', () => {
        const { root, entry } = game('windows game');
        const bin = join(root, 'node_modules', '.bin');

        mkdirSync(bin, { recursive: true });
        // Bun on Windows writes `blit.exe` and no extensionless shim. A `.cmd` stands in for it here: cmd.exe runs
        // it, and `sh` fails fast on it. Either way the checkup is attempted and reported, not skipped in silence.
        writeFileSync(join(bin, 'blit.cmd'), '@echo checkup ran\r\n');

        const result = runHook(entry, { args: ['never-run'], input: {} });

        assert.equal(result.status, 0);
        assert.match(result.stdout, /^BLIT386 session start\n\[session-start\] blit doctor:/);
    });
});
