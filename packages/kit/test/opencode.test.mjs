/**
 * The OpenCode adapter: what it emits, that its permission lists in `opencode.json` stay in step with the guard core
 * (`content/hooks/guard-core.cjs`), and that the generated `kit-guard.ts` plugin blocks what the guard core says to.
 *
 * Imports the built dist module; the package `pretest` script runs `pnpm run build` first.
 */

import { strict as assert } from 'node:assert';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { classifyFile, generateAgentFiles, generateOpenCodeAdapter, kitRoot } from '../dist/adapters.js';
import { VARS } from './hook-harness.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const { isDangerousCommand, isProtectedPath } = createRequire(import.meta.url)(
    join(here, '..', 'content', 'hooks', 'guard-core.cjs'),
);

const files = generateOpenCodeAdapter(kitRoot(), VARS);
const byPath = new Map(files.map((file) => [file.path, file.content]));
const config = JSON.parse(byPath.get('opencode.json'));

/** OpenCode's rule evaluation: `*` matches anything including `/`, the last matching rule wins, no match is allow. */
function evaluate(rules, subject) {
    let verdict = 'allow';

    for (const [pattern, action] of Object.entries(rules)) {
        // OpenCode's own matcher (`Wildcard.match`): `?` is one character, and a trailing ` *` may match nothing.
        const source = pattern
            .split('*')
            .map((part) => part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('?', '.'))
            .join('.*')
            .replace(/ \.\*$/, '( .*)?');

        if (new RegExp(`^${source}$`, 's').test(subject)) {
            verdict = action;
        }
    }

    return verdict;
}

describe('emitted files', () => {
    it('are opencode.json, the plugin, the guard core, and the bootstrap script', () => {
        assert.deepEqual(
            [...byPath.keys()].sort(),
            [
                '.opencode/hooks/bootstrap-core.cjs',
                '.opencode/hooks/guard-core.cjs',
                '.opencode/hooks/session-start.cjs',
                '.opencode/plugins/kit-guard.ts',
                'opencode.json',
            ].sort(),
        );

        for (const path of byPath.keys()) {
            assert.equal(classifyFile(path), 'kit-owned', path);
        }
    });

    it('render the package manager into the plugin and leave no placeholder behind', () => {
        const plugin = byPath.get('.opencode/plugins/kit-guard.ts');

        // biome-ignore lint/suspicious/noTemplateCurlyInString: the plugin's own source text, which interpolates.
        assert.ok(plugin.includes("session-start.cjs ${'pnpm install'}"));
        assert.ok(!plugin.includes('{{'));
    });

    it('add the shared skills folder once and no private skill copies', () => {
        const paths = generateAgentFiles(kitRoot(), VARS, ['opencode']).map((file) => file.path);

        assert.ok(paths.some((path) => path.startsWith('.agents/skills/run/')));
        assert.ok(!paths.some((path) => path.includes('/skills/') && !path.startsWith('.agents/')));
        assert.equal(new Set(paths).size, paths.length);
    });

    it('declare the schema, one formatter per file type, and the remote docs server', () => {
        assert.equal(config.$schema, 'https://opencode.ai/config.json');
        const { biome, prettier } = config.formatter;

        // Each tool owns its own file types: no extension is formatted twice, and the split is the format hook's.
        assert.deepEqual(
            biome.extensions.filter((ext) => prettier.extensions.includes(ext)),
            [],
        );
        assert.ok(biome.extensions.includes('.ts') && prettier.extensions.includes('.md'));
        assert.deepEqual(config.mcp, {
            'blit386-docs': { type: 'remote', url: 'https://blit386.dev/mcp', enabled: true },
        });
    });
});

describe('opencode.json permissions agree with the guard core', () => {
    const PATHS = [
        'package.json',
        'src/game.js',
        'pnpm-lock.yaml',
        'nested/dir/pnpm-lock.yaml',
        'package-lock.json',
        'bun.lockb',
        'yarn.lock',
        'Cargo.lock',
        '.env',
        '.env.local',
        '.env.production',
        'config/.env',
        '.env.example',
        'config/.env.example',
        'src/environment.js',
        'game.env.js',
        'my-pnpm-lock.yaml',
        'package-lock.json.bak',
    ];

    // Lock files are not secrets, so `read` is only held to the `.env` half of the rule.
    for (const rules of ['edit', 'read']) {
        it(`${rules}: denies exactly what isProtectedPath blocks`, () => {
            for (const path of rules === 'edit' ? PATHS : PATHS.filter((name) => name.includes('.env'))) {
                assert.equal(
                    evaluate(config.permission[rules], path) === 'deny',
                    isProtectedPath(path) !== null,
                    `${rules} ${path}`,
                );
            }
        });
    }

    // Every command the guard core denies, in the plain form a pattern can see. Quoting, `-C`, and `bash -c` tricks
    // are the plugin's job and are covered by the plugin tests below.
    const DENIED = [
        'git reset --hard',
        'git reset --hard HEAD~1',
        'git reset -q --hard',
        'git reset HEAD --hard',
        'git reset --har',
        'git reset --h',
        'git reset --hard;ls',
        'git checkout -- src/game.js',
        'git checkout .',
        'git checkout HEAD -- x',
        'git checkout -f main',
        'git checkout --force main',
        'git switch -f main',
        'git switch --force main',
        'git switch --discard-changes main',
        'git checkout -p',
        'git checkout --patch main',
        'git checkout --ours Makefile',
        'git checkout -3 Makefile',
        'git checkout --pathspec-from-file=list',
        'git checkout --for main',
        'git switch --for main',
        'git switch --disc main',
        'git restore src/game.js',
        'git restore .',
        'git clean -fd',
        'git clean',
        'git -c alias.n=reset n --hard',
        'git --config-env=alias.n=X n --hard',
        'git checkout-index -a -f',
        'git read-tree -u --reset HEAD',
        'git config alias.wipe "reset --hard"',
        'git config --global alias.st status',
        'GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=alias.n GIT_CONFIG_VALUE_0=reset git n --hard',
        `GIT_CONFIG_PARAMETERS="'alias.n=reset'" git n --hard`,
        'GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=user.name GIT_CONFIG_VALUE_0=x git config alias.n reset',
        'git config alias.n reset --get',
        'git reset --hard && git config remote.origin.push +main',
        'git config set --comment --get alias.n reset',
        'git config --rename-section staging alias',
        'git config --ren staging alias',
    ];
    const ASKED = [
        'git push --force',
        'git push -f origin main',
        'git push origin main --force-with-lease',
        'git push origin +main',
        'git branch -D old',
        'git push -uf origin main',
        'git push -fu origin main',
        'git branch -df old',
        'git branch -d -f old',
        'git branch --delete -f old',
        'git branch --delete --force old',
        'git stash drop',
        'git stash clear',
        'git -c remote.origin.push=+refs/heads/main push',
        'git -c remote.origin.mirror=true push',
        'git push --mirror',
        'git push origin --delete main',
        'git push -d origin main',
        'git push origin :main',
        'git push :main',
        'git -c remote.origin.push=:main push',
        'git --config-env=remote.origin.push=REFSPEC push',
        'git -c Remote.origin.Mirror=true push',
        'git -c REMOTE.origin.PUSH=+main push',
        'git config remote.origin.push +refs/heads/main:refs/heads/main',
        'git config remote.origin.mirror true',
        'GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=remote.origin.push GIT_CONFIG_VALUE_0=+main git push',
        'git config Remote.origin.PUSH +main',
        'git config REMOTE.origin.Mirror true',
        'git config --rename-section staging remote.origin',
        "git config 'remote.origin.push' +main",
        'git config "remote.origin.mirror" true',
        'git config rEmote.origin.pUsH +main',
        "git config 'reMOTE.origin.MiRrOr' true",
        'git config --rename-section staging Remote.origin',
        'git config --ren staging remote.origin',
    ];
    const ALLOWED = [
        'git status',
        'git reset --soft HEAD~1',
        'git reset --help',
        'git checkout -b feature',
        'git checkout main',
        'git checkout --track origin/feature',
        'git switch main',
        'git switch -c feature',
        'git switch --force-create feature',
        'git checkout 1.8.0',
        'git checkout -b leaf',
        'git checkout --orphan gh-pages',
        'git checkout --detach',
        'git restore --staged src/game.js',
        'git clean -n',
        'git clean --dry-run',
        'git push origin foo-feature',
        'git push --follow-tags',
        'git branch -d old',
        'git push -u origin main',
        'git branch -f main origin/main',
        'git --no-pager grep -n restore',
        'git stash pop',
        'git -c user.name=x commit -m y',
        'git read-tree HEAD',
        'git push origin HEAD:main',
        'git push --dry-run origin main',
        'git rm -rf build',
        'git worktree remove --force ../wt',
        'git config --get alias.x',
        'git config alias.x',
        'git config user.name x',
        'git config remote.origin.pushurl url',
        "git config 'remote.origin.pushurl' url",
        'git config user.email a@b.com',
        'git config branch.main.merge refs/heads/main',
        'git config core.editor vim',
        'git config remote.origin.url https://example.com/x.git',
        'git config remote.origin.fetch +refs/heads/*:refs/remotes/origin/*',
    ];

    it('bash: maps each guard-core verdict to the same permission', () => {
        for (const [commands, decision, permission] of [
            [DENIED, 'deny', 'deny'],
            [ASKED, 'ask', 'ask'],
            [ALLOWED, undefined, 'allow'],
        ]) {
            for (const command of commands) {
                assert.equal(isDangerousCommand(command)?.decision, decision, `guard core: ${command}`);
                assert.equal(evaluate(config.permission.bash, command), permission, `permission: ${command}`);
            }
        }
    });
});

describe('the kit-guard.ts plugin', () => {
    /** Load the generated plugin next to its guard core, the way a game has them. */
    async function loadPlugin() {
        const root = mkdtempSync(join(tmpdir(), 'blit-opencode-plugin-'));

        for (const file of files) {
            mkdirSync(dirname(join(root, file.path)), { recursive: true });
            writeFileSync(join(root, file.path), file.content);
        }

        const module = await import(pathToFileURL(join(root, '.opencode', 'plugins', 'kit-guard.ts')).href);
        const calls = [];
        // Bun's `$`: a tagged template whose result is a chain of modifiers, awaited at the end.
        const $ = (strings, ...values) => {
            const call = { command: strings.join(''), values, cwd: null, env: null };
            const chain = {
                cwd: (cwd) => {
                    call.cwd = cwd;
                    return chain;
                },
                env: (env) => {
                    call.env = env;
                    return chain;
                },
                quiet: () => chain,
                throws: () => chain,
                // biome-ignore lint/suspicious/noThenProperty: Bun's `$` result is a thenable, and the plugin awaits it.
                then: (resolve) => {
                    calls.push(call);
                    resolve();
                },
            };

            return chain;
        };
        const hooks = await module.KitGuard({ $, directory: root });

        return { hooks, calls, root, dispose: () => rmSync(root, { recursive: true, force: true }) };
    }

    const tool = (hooks, name, args) => hooks['tool.execute.before']({ tool: name }, { args });

    it('blocks destructive git commands, including the ones a pattern misses', async () => {
        const { hooks, dispose } = await loadPlugin();

        try {
            for (const command of [
                'git reset --hard',
                'bash -c "git reset --hard"',
                "git 'reset' --hard",
                'git -C . clean -fd',
            ]) {
                await assert.rejects(tool(hooks, 'bash', { command }), /destructive git command/, command);
            }

            for (const command of ['git status', 'git push --force', 'git clean -n']) {
                await tool(hooks, 'bash', { command });
            }
        } finally {
            dispose();
        }
    });

    it('blocks an ask-tier command opencode.json cannot see as written, and leaves the rest to its prompt (BT-803)', async () => {
        const { hooks, dispose } = await loadPlugin();

        try {
            // OpenCode checks each tree-sitter `command` node's text against the case-sensitive globs, so these run
            // with no prompt unless the plugin blocks them.
            for (const command of [
                'GIT push --force',
                'git.exe branch -D old',
                'git -C "my dir" push -f',
                'git push -uvf',
                'git branch -d old -f',
                'git\tpush -f',
                'git config remote.origin.push\t+main',
                'export GIT_CONFIG_KEY_0=remote.origin.push GIT_CONFIG_VALUE_0=+main GIT_CONFIG_COUNT=1',
                'bash -c "git stash drop"',
                'eval x \\; git push -f',
                'bash <<EOF\ngit push -f\nEOF',
                // A seen part must not carry an unseen one: an earlier "always" for `git stash drop` would run both.
                'git stash drop; GIT push --force',
                // A command substitution inside double quotes runs too, and OpenCode checks it on its own.
                'git stash drop "$(GIT push -f)"',
                'git stash drop "`GIT push -f`"',
                // Quoting the plugin does not model: an ANSI-C string can hold a quote, and a quote in a comment opens
                // nothing, so either one would hide the separator before `GIT push -f`.
                "git stash drop $'\\'' ; GIT push -f #'",
                "git stash drop #'\nGIT push -f\n'",
                // OpenCode never checks a part that only sets variables, so its match must not count.
                'export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0 GIT_CONFIG_VALUE_0; GIT_CONFIG_KEY_0=remote.origin.push GIT_CONFIG_VALUE_0=+main; git push',
            ]) {
                assert.equal(isDangerousCommand(command)?.decision, 'ask', `guard core: ${command}`);
                await assert.rejects(tool(hooks, 'bash', { command }), /plain git command/, command);
            }

            // OpenCode asks about these itself, subshells and command substitutions included (it checks every
            // command node inside them), so the user can still approve them.
            for (const command of [
                'git push --force',
                'git branch -D old',
                'git stash clear',
                '(git push -f)',
                'echo $(git stash clear)',
                'echo `git stash drop`',
                'echo "a" $(git stash clear)',
                'git commit -m "a; b" && git push -f',
                "git config 'remote.origin.push' +main",
                'GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=remote.origin.push GIT_CONFIG_VALUE_0=+main git push',
            ]) {
                assert.equal(isDangerousCommand(command)?.decision, 'ask', `guard core: ${command}`);
                await tool(hooks, 'bash', { command });
            }
        } finally {
            dispose();
        }
    });

    it('blocks edits to lock files and .env files through every edit tool, and allows .env.example', async () => {
        const { hooks, dispose } = await loadPlugin();

        try {
            for (const name of ['edit', 'write', 'multiedit']) {
                await assert.rejects(tool(hooks, name, { filePath: 'pnpm-lock.yaml' }), /package manager/, name);
                await assert.rejects(tool(hooks, name, { filePath: 'config/.env.local' }), /secrets/, name);
                await tool(hooks, name, { filePath: '.env.example' });
            }

            const patch = (...lines) => ({ patchText: ['*** Begin Patch', ...lines, '*** End Patch'].join('\n') });

            await tool(hooks, 'apply_patch', patch('*** Update File: src/game.js', '@@', '-a', '+b'));
            await tool(hooks, 'apply_patch', patch('*** Add File: .env.example', '+X=1'));
            await assert.rejects(
                tool(hooks, 'apply_patch', patch('*** Update File: src/game.js', '*** Delete File: package-lock.json')),
                /package manager/,
            );
            await assert.rejects(tool(hooks, 'apply_patch', patch('*** Move to: .env')), /secrets/);

            // OpenCode's parser takes whatever follows the colon, trimmed, so a header need not have a space.
            for (const header of [
                '*** Update File:.env',
                '*** Add File:\t.env.local',
                '  *** Delete File:pnpm-lock.yaml',
            ]) {
                await assert.rejects(tool(hooks, 'apply_patch', patch(header)), /secrets|package manager/, header);
            }
        } finally {
            dispose();
        }
    });

    it('fails closed when it cannot tell what a call would do', async () => {
        const { hooks, dispose } = await loadPlugin();

        try {
            await assert.rejects(tool(hooks, 'edit', {}), /could not read/);
            await assert.rejects(tool(hooks, 'write', { filePath: 42 }), /could not read/);
            await assert.rejects(tool(hooks, 'apply_patch', { patchText: 'nothing useful' }), /could not read/);
            await assert.rejects(tool(hooks, 'apply_patch', {}), /could not read/);
            await assert.rejects(tool(hooks, 'bash', { command: ['git', 'status'] }), /could not read/);
            await assert.rejects(tool(hooks, 'bash', undefined), /could not read/);
            await tool(hooks, 'read', {});
        } finally {
            dispose();
        }
    });

    it('runs the bootstrap script for a session you open, not for a subagent or any other event', async () => {
        const { hooks, calls, root, dispose } = await loadPlugin();
        const created = (parentID) => ({ event: { type: 'session.created', properties: { info: { parentID } } } });

        try {
            await hooks.event({ event: { type: 'session.idle', properties: {} } });
            await hooks.event(created('ses_parent'));
            assert.equal(calls.length, 0);

            await hooks.event(created(undefined));
            assert.equal(calls.length, 1);
            // Node, not `sh`, so the bootstrap also runs on Windows; the install command is one interpolated argument.
            assert.equal(calls[0].command, 'node .opencode/hooks/session-start.cjs ');
            assert.deepEqual(calls[0].values, ['pnpm install']);
            assert.equal(calls[0].cwd, root);
        } finally {
            dispose();
        }
    });

    it('is wired in the hooks manifest for exactly the events it handles', () => {
        const manifest = JSON.parse(readFileSync(join(here, '..', 'content', 'hooks.manifest.json'), 'utf8'));
        const events = new Set(manifest.hooks.flatMap((hook) => (hook.opencode ? [hook.opencode.event] : [])));

        assert.deepEqual([...events].sort(), ['session.created', 'tool.execute.before']);
    });
});

describe('the kit-guard.ts plugin without a working guard core', () => {
    // OpenCode drops a plugin whose import throws, so the plugin must load anyway and block what it guards (BT-795).
    for (const [label, guardCore] of [
        ['missing', null],
        ['crashing as it loads', "throw new Error('broken guard core');\n"],
    ]) {
        it(`blocks shell, edit, and patch calls when guard-core.cjs is ${label}`, async () => {
            const root = mkdtempSync(join(tmpdir(), 'blit-opencode-no-core-'));

            try {
                const plugin = join(root, '.opencode', 'plugins', 'kit-guard.ts');

                mkdirSync(join(root, '.opencode', 'plugins'), { recursive: true });
                mkdirSync(join(root, '.opencode', 'hooks'), { recursive: true });
                writeFileSync(plugin, byPath.get('.opencode/plugins/kit-guard.ts'));

                if (guardCore !== null) {
                    writeFileSync(join(root, '.opencode', 'hooks', 'guard-core.cjs'), guardCore);
                }

                const { KitGuard } = await import(pathToFileURL(plugin).href);
                const hooks = await KitGuard({ $: null, directory: root });
                const call = (name, args) => hooks['tool.execute.before']({ tool: name }, { args });

                await assert.rejects(
                    call('bash', { command: 'git status' }),
                    /^Error: \[BLOCKED\] The guard could not run/,
                );
                await assert.rejects(
                    call('edit', { filePath: 'src/game.js' }),
                    /^Error: \[BLOCKED\] The guard could not run/,
                );
                await assert.rejects(call('apply_patch', { patchText: '' }), /\[BLOCKED\]/);
                await call('read', { filePath: 'src/game.js' });
            } finally {
                rmSync(root, { recursive: true, force: true });
            }
        });
    }
});

describe('the kit-guard.ts plugin with a broken copy of the bash rules', () => {
    // The rules are parsed inside the call, not as the plugin loads, so a broken copy blocks an ask-tier command
    // instead of making OpenCode drop the plugin (BT-803).
    it('still loads, blocks an ask-tier command, and allows an ordinary one', async () => {
        const root = mkdtempSync(join(tmpdir(), 'blit-opencode-bad-rules-'));

        try {
            for (const file of files) {
                const content =
                    file.path === '.opencode/plugins/kit-guard.ts'
                        ? file.content.replace(/JSON\.parse\('[^\n]*'\)/, "JSON.parse('{{openCodeBashRules}}')")
                        : file.content;

                assert.ok(file.path !== '.opencode/plugins/kit-guard.ts' || content !== file.content, 'rules replaced');
                mkdirSync(dirname(join(root, file.path)), { recursive: true });
                writeFileSync(join(root, file.path), content);
            }

            const { KitGuard } = await import(pathToFileURL(join(root, '.opencode', 'plugins', 'kit-guard.ts')).href);
            const hooks = await KitGuard({ $: null, directory: root });
            const call = (command) => hooks['tool.execute.before']({ tool: 'bash' }, { args: { command } });

            await assert.rejects(call('git push --force'));
            await call('git status');
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
});
