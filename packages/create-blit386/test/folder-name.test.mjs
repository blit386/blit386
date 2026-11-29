/**
 * The CLI refuses a folder name Windows cannot create - anywhere in the path the user typed - with a sentence, and
 * creates nothing. `folderNameProblem` itself is unit-tested in env.test.mjs; this covers how index.ts applies it.
 */

import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { cli } from './helpers.mjs';

test('refuses a folder name Windows cannot create, anywhere in the path', () => {
    const work = mkdtempSync(join(tmpdir(), 'cbt-folder-name-'));

    try {
        for (const [dir, named] of [
            ['what?', 'what?'],
            ['aux', 'aux'],
            ['bad:parent/my-game', 'bad:parent'],
            ['games/trailing./my-game', 'trailing.'],
        ]) {
            const result = spawnSync(process.execPath, [cli, dir, '--yes', '--no-install', '--no-git'], {
                cwd: work,
                encoding: 'utf8',
                env: { ...process.env, npm_config_user_agent: 'npm/10.9.0 node/v22.18.0' },
            });

            assert.equal(result.status, 1, dir);
            assert.ok(
                `${result.stdout}${result.stderr}`.includes(`I cannot use "${named}" as a folder name`),
                `${dir}: ${result.stdout}${result.stderr}`,
            );
        }

        assert.deepEqual(readdirSync(work), [], 'nothing is created for a refused name');
    } finally {
        rmSync(work, { recursive: true, force: true });
    }
});
