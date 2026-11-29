/**
 * The Claude Code and Gemini CLI guard entries fail closed when they cannot run at all (BT-775): with guard-core.cjs
 * missing beside them the entry itself exits 2, and - for Claude Code, which lets a call through when a hook cannot
 * start or exits 1 - the manifest entries set `onFailure: block`.
 */

import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { hooksDir, runHook } from './hook-harness.mjs';

const HARD_RESET = ['git', 'reset', '--hard'].join(' ');

describe('a guard entry whose guard-core.cjs will not load', () => {
    const lone = mkdtempSync(join(tmpdir(), 'blit-lone-guard-'));

    after(() => rmSync(lone, { recursive: true, force: true }));

    /** Run `script`, copied alone into a directory without guard-core.cjs, with `input` on stdin. */
    const runAlone = (script, input) => {
        cpSync(join(hooksDir, script), join(lone, script));
        return runHook(join(lone, script), { input });
    };

    it('blocks in both of shell-safety.cjs protocols', () => {
        const result = runAlone('shell-safety.cjs', {
            hook_event_name: 'PreToolUse',
            tool_name: 'Bash',
            tool_input: { command: 'ls' },
        });

        assert.equal(result.status, 2);
        assert.match(result.stderr, /The guard could not run/);
        assert.equal(JSON.parse(result.stdout).permission, 'deny');
    });

    it('blocks in protect-files.cjs and shell-guard.cjs', () => {
        for (const [script, input] of [
            ['protect-files.cjs', { tool_input: { file_path: 'src/game.js' } }],
            ['shell-guard.cjs', { tool_input: { command: 'ls' } }],
        ]) {
            const result = runAlone(script, input);

            assert.equal(result.status, 2, script);
            assert.match(result.stderr, /\[BLOCKED\] The guard could not run/, script);
        }
    });
});

describe("the manifest's Claude Code guard commands", () => {
    const manifest = JSON.parse(readFileSync(join(hooksDir, '..', 'hooks.manifest.json'), 'utf8'));
    const blockFor = (id) => manifest.hooks.find((hook) => hook.id === id).claude;
    const shellBlock = blockFor('block-dangerous-shell');
    const filesBlock = blockFor('protect-generated-and-secret-files');

    const root = mkdtempSync(join(tmpdir(), 'blit-claude-guard-'));

    mkdirSync(join(root, '.claude', 'hooks'), { recursive: true });
    for (const script of ['shell-safety.cjs', 'protect-files.cjs', 'guard-core.cjs']) {
        cpSync(join(hooksDir, script), join(root, '.claude', 'hooks', script));
    }

    after(() => rmSync(root, { recursive: true, force: true }));

    /** Run one settings.json hook in exec form, as Claude Code does: no shell, the project placeholder filled in. */
    const run = ({ command, args }, input) =>
        spawnSync(
            command,
            // biome-ignore lint/suspicious/noTemplateCurlyInString: Claude Code's own placeholder, not a template literal.
            args.map((arg) => arg.replaceAll('${CLAUDE_PROJECT_DIR}', root)),
            { input: JSON.stringify(input), encoding: 'utf8' },
        );
    const shell = (tool, command) => ({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { command } });
    const write = (file) => ({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: file } });

    it('pass the guard verdicts through unchanged', () => {
        assert.equal(run(shellBlock, shell('Bash', HARD_RESET)).status, 2);
        assert.equal(run(shellBlock, shell('PowerShell', HARD_RESET)).status, 2);
        assert.equal(run(shellBlock, shell('Bash', 'ls')).status, 0);
        assert.equal(run(filesBlock, write(join(root, '.env'))).status, 2);
        assert.equal(run(filesBlock, write(join(root, 'src', 'game.js'))).status, 0);

        const ask = run(shellBlock, shell('Bash', 'git push --force'));
        assert.equal(ask.status, 0);
        assert.equal(JSON.parse(ask.stdout).hookSpecificOutput.permissionDecision, 'ask');
    });

    it('are wired in exec form, with onFailure set to block', () => {
        // Exec form (`args`) spawns `node` directly, so the same entry works under Git Bash, PowerShell, and sh.
        // Claude Code lets a call through when a hook cannot start or exits 1; `onFailure: block` closes that.
        for (const block of [shellBlock, filesBlock]) {
            assert.equal(block.command, 'node');
            assert.equal(block.args.length, 1);
            assert.equal(block.onFailure, 'block');
        }
    });

    it('guard the PowerShell tool too, which Claude Code uses on Windows without Git Bash', () => {
        assert.deepEqual(shellBlock.matcher.split('|'), ['Bash', 'PowerShell']);
    });
});
