/**
 * Unit tests for the environment guards.
 *
 * meetsNodeFloor is the logic behind the Node version gate; we check it across the boundary and on odd inputs.
 * Requires `pnpm run build` first (imports the built dist module); CI runs the build before the tests.
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { folderNameProblem, meetsNodeFloor, NODE_FLOOR, npmKeptFlags, quoteIfSpaced } from '../dist/env.js';

test('meetsNodeFloor accepts the floor and newer versions', () => {
    assert.equal(meetsNodeFloor(NODE_FLOOR), true, 'exact floor must pass');
    assert.equal(meetsNodeFloor('22.18.1'), true, 'newer patch must pass');
    assert.equal(meetsNodeFloor('22.19.0'), true, 'newer minor must pass');
    assert.equal(meetsNodeFloor('23.0.0'), true, 'newer major must pass');
    assert.equal(meetsNodeFloor('24.5.2'), true, 'much newer must pass');
});

test('meetsNodeFloor rejects versions below the floor', () => {
    assert.equal(meetsNodeFloor('22.17.9'), false, 'older patch must fail');
    assert.equal(meetsNodeFloor('22.0.0'), false, 'older minor must fail');
    assert.equal(meetsNodeFloor('20.19.0'), false, 'older major must fail');
    assert.equal(meetsNodeFloor('18.0.0'), false, 'much older must fail');
});

test('meetsNodeFloor tolerates pre-release and short version strings', () => {
    assert.equal(meetsNodeFloor('23.0.0-nightly'), true, 'pre-release tag is ignored');
    assert.equal(meetsNodeFloor('22.18'), true, 'missing patch is treated as 0 and still meets the floor');
    assert.equal(meetsNodeFloor('22'), false, 'missing minor is treated as 0 and falls below the floor');
});

test('meetsNodeFloor compares against a custom floor', () => {
    assert.equal(meetsNodeFloor('1.2.3', '1.2.3'), true);
    assert.equal(meetsNodeFloor('1.2.2', '1.2.3'), false);
    assert.equal(meetsNodeFloor('2.0.0', '1.9.9'), true);
});

test('quoteIfSpaced quotes only paths that contain whitespace', () => {
    assert.equal(quoteIfSpaced('my-game'), 'my-game');
    assert.equal(quoteIfSpaced('My Game'), '"My Game"');
    assert.equal(quoteIfSpaced('a\tb'), '"a\tb"');
});

test('npmKeptFlags recovers the flags npm 10 and 11 keep when no -- comes before them', () => {
    const none = { ts: false, noInstall: false, noGit: false, positionals: ['my-game'] };

    assert.deepEqual(npmKeptFlags({}, ['my-game']), none);

    // What `npm create blit386 my-game --ts --no-install --no-git --agent claude,cursor` hands over.
    assert.deepEqual(
        npmKeptFlags(
            {
                npm_config_ts: 'true',
                npm_config_install: '',
                npm_config_git: 'false',
                npm_config_agent: 'true',
            },
            ['my-game', 'claude,cursor'],
        ),
        { ts: true, noInstall: true, noGit: true, agent: 'claude,cursor', positionals: ['my-game'] },
    );

    // npm's own `git` setting is the git command, never the word false, unless `--no-git` was typed. Its own `yes`
    // (`npx -y`) means "install without asking" and must not skip the wizard, so it is never read.
    assert.deepEqual(npmKeptFlags({ npm_config_git: 'git', npm_config_yes: 'true' }, ['my-game']), none);
});

test('npmKeptFlags finds the --agent names wherever npm left them', () => {
    /** The recovered names and the positionals left for the folder. */
    const kept = (agent, positionals) => {
        const { agent: names, positionals: rest } = npmKeptFlags({ npm_config_agent: agent }, positionals);

        return [names, rest];
    };

    // `--agent=claude` carries the name in the variable and leaves the positionals alone.
    assert.deepEqual(kept('claude', ['my-game']), ['claude', ['my-game']]);

    // `--agent claude`: the name is a leftover positional, after the folder or before it.
    assert.deepEqual(kept('true', ['my-game', 'claude']), ['claude', ['my-game']]);
    assert.deepEqual(kept('true', ['claude', 'my-game']), ['claude', ['my-game']]);

    // No folder at all: the name is not mistaken for one, so the folder question (or the default) still applies.
    assert.deepEqual(kept('true', ['claude']), ['claude', []]);

    // A folder that happens to be called like an assistant stays the folder when a name follows it.
    assert.deepEqual(kept('true', ['claude', 'cursor']), ['cursor', ['claude']]);

    // A repeated flag arrives as its values joined by a blank line, in both spellings.
    assert.deepEqual(kept('true\n\ntrue', ['my-game', 'claude', 'cursor']), ['cursor,claude', ['my-game']]);
    assert.deepEqual(kept('claude\n\ncursor', ['my-game']), ['claude,cursor', ['my-game']]);

    // `--agent` with nothing after it: an empty name, which the CLI reports as "needs an assistant name".
    assert.deepEqual(kept('true', ['my-game']), ['', ['my-game']]);
});

test('folderNameProblem rejects names Windows cannot create', () => {
    for (const name of ['my-game', 'My Game!', 'naïve-game', 'game.v2', 'console', 'com10']) {
        assert.equal(folderNameProblem(name), null, name);
    }

    for (const name of [
        'bad:name',
        'what?',
        'a*b',
        'a|b',
        'a<b>',
        'say "hi"',
        'back\\slash',
        'game.',
        'game ',
        'aux',
        'CON',
        'nul.txt',
        'com1',
    ]) {
        assert.equal(typeof folderNameProblem(name), 'string', name);
    }
});
