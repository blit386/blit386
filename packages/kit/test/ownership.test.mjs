/**
 * Unit tests for the shared ownership module - the single source of truth for which generated files
 * the kit owns and which project-relative paths each AI assistant occupies.
 *
 * Both `create-blit386` (scaffold time) and `blit agents sync` / `add` (sync time) classify files
 * through this module, so a drift between them is no longer expressible. The producer/matcher tests
 * at the bottom are the ones that earn their keep: they fail if an adapter starts emitting a path
 * that no ownership prefix covers, which would otherwise mean sync silently never regenerates it.
 *
 * Imports the built dist modules; the package `pretest` script runs `pnpm run build` first.
 */

import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
    AGENT_ADAPTERS,
    agentsFile,
    collectDocs,
    generateAgentFiles,
    generateClaudeAdapter,
    generateAntigravityAdapter,
    generateCopilotAdapter,
    generateCursorAdapter,
    generateSharedSkills,
    kitRoot,
} from '../dist/adapters.js';
import {
    AGENT_KINDS,
    AGENT_SPECS,
    CLAUDE_LAUNCH_JSON,
    classifyFile,
    hasAgentFiles,
    isKitManaged,
    SHARED_SKILLS_DIR,
} from '../dist/ownership.js';
import { SHELL_CASES } from './shell-cases.mjs';

/** The shipped Zed guide, which carries the paste-in tool_permissions snippet (moved out of AGENTS.md, BT-777). */
const zedDoc = () => collectDocs(kitRoot()).find((file) => file.path === 'docs/zed.md')?.content ?? '';

/** A path in the shared skills folder, which several agents may read at once. */
const SHARED_SKILL = `${SHARED_SKILLS_DIR}run/SKILL.md`;

/** Every subset of `AGENT_KINDS`, the empty one included - small enough to enumerate. */
const AGENT_SUBSETS = [[]];
for (const kind of AGENT_KINDS) {
    for (const subset of [...AGENT_SUBSETS]) {
        AGENT_SUBSETS.push([...subset, kind]);
    }
}

/** Template vars sufficient to render every adapter file (package-manager commands, project name). */
const VARS = {
    projectName: 'test-game',
    packageName: 'test-game',
    pmInstall: 'npm install',
    pmRunDev: 'npm run dev',
    pmRunBuild: 'npm run build',
    pmRunFormat: 'npm run format',
    pmRunLint: 'npm run lint',
    entryFile: '/src/game.js',
    gameFile: 'src/game.js',
};

test('classifyFile returns shared for the two managed-region files', () => {
    assert.equal(classifyFile('AGENTS.md'), 'shared');
    assert.equal(classifyFile('CLAUDE.md'), 'shared');
});

test('classifyFile returns kit-owned for every managed directory and exact path', () => {
    const kitOwned = [
        'docs/getting-started.md',
        '.claude/rules/blit386.md',
        '.claude/skills/run/SKILL.md',
        '.claude/hooks/shell-safety.cjs',
        '.claude/settings.json',
        '.cursor/rules/blit386.mdc',
        '.cursor/hooks.json',
        '.cursor/hooks/shell-safety.cjs',
        '.cursor/hooks/guard-core.cjs',
        '.cursor/skills/run/SKILL.md',
        SHARED_SKILL,
    ];

    for (const path of kitOwned) {
        assert.equal(classifyFile(path), 'kit-owned', `${path} should be kit-owned`);
    }
});

test('classifyFile returns user-owned for game sources and project config', () => {
    const userOwned = ['src/game.js', 'package.json', 'README.md', 'index.html', 'vite.config.js', 'jsconfig.json'];

    for (const path of userOwned) {
        assert.equal(classifyFile(path), 'user-owned', `${path} should be user-owned`);
    }
});

test('classifyFile classifies files nested deeper inside a managed directory', () => {
    assert.equal(classifyFile('.claude/rules/nested/deep.md'), 'kit-owned');
    assert.equal(classifyFile('docs/guides/sprites.md'), 'kit-owned');
});

test('classifyFile normalizes Windows separators', () => {
    assert.equal(classifyFile('docs\\basics.md'), 'kit-owned');
    assert.equal(classifyFile('.claude\\rules\\blit386.md'), 'kit-owned');
});

test('classifyFile does not match a sibling of a managed directory', () => {
    // The trailing slash on every directory constant is what keeps these user-owned.
    assert.equal(classifyFile('.claude/rulesbackup.md'), 'user-owned');
    assert.equal(classifyFile('docs-archive/notes.md'), 'user-owned');
    assert.equal(classifyFile('.cursorignore'), 'user-owned');
    assert.equal(classifyFile('CLAUDE.md.bak'), 'user-owned');
});

test('.agents/ is claimed by exact paths only, never by its bare prefix', () => {
    // Antigravity owns exact files beside the shared skills folder; nothing else under `.agents/` is the kit's.
    assert.equal(SHARED_SKILLS_DIR, '.agents/skills/');

    for (const path of ['.agents/hooks.json', '.agents/hooks/antigravity-guard.cjs', '.agents/mcp_config.json']) {
        assert.equal(classifyFile(path), 'kit-owned', path);
    }

    for (const path of [
        '.agents/notes.md',
        '.agents/rules/mine.md',
        '.agents/agents/helper.md',
        '.agents/plugins/p.json',
    ]) {
        assert.equal(classifyFile(path), 'user-owned', `${path} must not be claimed through a .agents/ prefix`);
    }
});

test('.mcp.json belongs to Claude Code and Copilot alike, and makes neither look set up', () => {
    // Both read the root `.mcp.json` in the same shape; claiming it privately for either would make a game with only
    // the other drag the first one's files in on the next sync.
    assert.equal(classifyFile('.mcp.json'), 'kit-owned');

    for (const kind of AGENT_KINDS) {
        assert.equal(hasAgentFiles([{ path: '.mcp.json' }], kind), false, kind);
    }

    const claude = generateClaudeAdapter(kitRoot(), VARS).find((file) => file.path === '.mcp.json');
    const copilot = generateCopilotAdapter(kitRoot(), VARS).find((file) => file.path === '.mcp.json');
    assert.equal(copilot.content, claude.content, 'a shared path must be generated byte-identically by every reader');
});

test('Copilot claims .github/hooks/ and its setup workflow, never the rest of .github/ or .vscode/', () => {
    for (const path of [
        '.github/hooks/blit.json',
        '.github/hooks/copilot-hook.cjs',
        '.github/workflows/copilot-setup-steps.yml',
    ]) {
        assert.equal(classifyFile(path), 'kit-owned', path);
    }

    for (const path of [
        '.github/workflows/ci.yml',
        '.github/copilot-instructions.md',
        '.vscode/mcp.json',
        '.vscode/settings.json',
    ]) {
        assert.equal(classifyFile(path), 'user-owned', path);
    }

    assert.equal(hasAgentFiles([{ path: '.github/hooks/blit.json' }], 'copilot'), true);
    assert.equal(AGENT_SPECS.copilot.readsSharedSkills, true);
});

test('isKitManaged is true only for kit-owned and shared', () => {
    assert.equal(isKitManaged('kit-owned'), true);
    assert.equal(isKitManaged('shared'), true);
    assert.equal(isKitManaged('user-owned'), false);
});

test('hasAgentFiles detects Claude from CLAUDE.md or a .claude/ path alone', () => {
    assert.equal(hasAgentFiles([{ path: 'CLAUDE.md' }], 'claude'), true);
    assert.equal(hasAgentFiles([{ path: '.claude/settings.json' }], 'claude'), true);
});

test('hasAgentFiles detects Cursor without claiming the project has Claude', () => {
    const files = [{ path: '.cursor/hooks.json' }, { path: 'src/game.js' }];

    assert.equal(hasAgentFiles(files, 'cursor'), true);
    assert.equal(hasAgentFiles(files, 'claude'), false);
});

test('hasAgentFiles is false for an empty or user-owned-only file list', () => {
    assert.equal(hasAgentFiles([], 'claude'), false);
    assert.equal(hasAgentFiles([], 'cursor'), false);
    assert.equal(hasAgentFiles([{ path: 'src/game.js' }, { path: 'AGENTS.md' }], 'claude'), false);
});

test('a tracked shared skill never makes any agent look set up', () => {
    // Otherwise one reader being set up would drag every other reader's files into the next sync.
    for (const kind of AGENT_KINDS) {
        assert.equal(hasAgentFiles([{ path: SHARED_SKILL }], kind), false, kind);
    }
});

test('the shared skills folder is emitted once while any reader is set up, and never otherwise', () => {
    const root = kitRoot();

    for (const agents of AGENT_SUBSETS) {
        const paths = generateAgentFiles(root, VARS, agents).map((file) => file.path);
        const shared = paths.filter((path) => path.startsWith(SHARED_SKILLS_DIR));
        const wanted = agents.some((kind) => AGENT_SPECS[kind].readsSharedSkills);

        assert.equal(shared.length > 0, wanted, `[${agents}] shared skills emitted: ${shared.length}`);
        assert.equal(new Set(paths).size, paths.length, `[${agents}] every path is emitted at most once`);
    }
});

test('Zed reads the shared skills folder and ships only a merged settings.json, with no agent key or rules file', () => {
    assert.equal(AGENT_SPECS.zed.readsSharedSkills, true);

    const files = generateAgentFiles(kitRoot(), VARS, ['zed']);
    const settingsFile = files.find((file) => file.path === '.zed/settings.json');

    assert.ok(settingsFile, 'Zed should emit .zed/settings.json');
    assert.equal(classifyFile('.zed/settings.json'), 'kit-owned');
    assert.equal(classifyFile('.zed/tasks.json'), 'user-owned', 'only settings.json is kit-owned under .zed/');

    const settings = JSON.parse(settingsFile.content);
    assert.equal(settings.format_on_save, 'on');
    assert.deepEqual(settings.languages.JavaScript, { formatter: { language_server: { name: 'biome' } } });
    for (const language of ['TypeScript', 'JSON', 'JSONC']) {
        assert.deepEqual(settings.languages[language], settings.languages.JavaScript, language);
    }
    assert.deepEqual(settings.context_servers, { 'blit386-docs': { url: 'https://blit386.dev/mcp' } });
    assert.ok(!('agent' in settings), 'project settings have no agent field; a key there is silently ignored');

    // Zed reads the first match of a fixed rules list, and each entry would hide AGENTS.md.
    for (const hidden of ['.rules', '.cursorrules', '.windsurfrules', '.clinerules']) {
        assert.ok(!files.some((file) => file.path === hidden), `${hidden} must never be emitted`);
    }
});

test('Antigravity reads the shared skills folder; Claude Code and Cursor keep private copies', () => {
    assert.equal(AGENT_SPECS.antigravity.readsSharedSkills, true);
    // Claude Code does not read `.agents/skills/`; Cursor is unverified. Flip only with a source.
    assert.equal(AGENT_SPECS.claude.readsSharedSkills, false);
    assert.equal(AGENT_SPECS.cursor.readsSharedSkills, false);
});

test('the registry has one entry per AgentKind, each emitting its own MCP config', () => {
    const root = kitRoot();

    assert.deepEqual(Object.keys(AGENT_ADAPTERS).sort(), [...AGENT_KINDS].sort());

    for (const kind of AGENT_KINDS) {
        const adapter = AGENT_ADAPTERS[kind];

        assert.equal(adapter.label, AGENT_SPECS[kind].label);
        assert.ok(
            adapter.generate(root, VARS).some((file) => file.path === adapter.mcpConfig),
            `${kind} should emit ${adapter.mcpConfig}`,
        );
    }
});

test('Claude ships guard-core.cjs beside protect-files.cjs; Cursor gets no protect-files.cjs', () => {
    const root = kitRoot();
    const claude = generateClaudeAdapter(root, VARS).map((file) => file.path);
    const cursor = generateCursorAdapter(root, VARS).map((file) => file.path);

    assert.ok(claude.includes('.claude/hooks/protect-files.cjs'));
    assert.ok(claude.includes('.claude/hooks/guard-core.cjs'), 'a required sibling must ship with its hook');
    assert.equal(
        cursor.some((path) => path.endsWith('protect-files.cjs')),
        false,
    );
});

test('Cursor shell safety starts through node and ships the entry with the guard core', () => {
    const root = kitRoot();
    const files = generateCursorAdapter(root, VARS);
    const hooksFile = files.find((file) => file.path === '.cursor/hooks.json');
    assert.ok(hooksFile, 'expected .cursor/hooks.json');
    const hooksJson = JSON.parse(hooksFile.content);
    const command = hooksJson.hooks.beforeShellExecution[0].command;

    assert.equal(command, 'node .cursor/hooks/shell-safety.cjs');
    assert.ok(files.some((file) => file.path === '.cursor/hooks/shell-safety.cjs'));
    assert.ok(files.some((file) => file.path === '.cursor/hooks/guard-core.cjs'));
    assert.equal(
        files.some((file) => file.path.includes('session-start')),
        false,
        'Cursor has no session-start event, so it gets no bootstrap script',
    );
});

test('the Claude launch config is user-owned and emitted only by the Claude adapter', () => {
    const root = kitRoot();

    assert.equal(CLAUDE_LAUNCH_JSON, '.claude/launch.json');
    assert.equal(classifyFile(CLAUDE_LAUNCH_JSON), 'user-owned');
    assert.ok(generateClaudeAdapter(root, VARS).some((file) => file.path === CLAUDE_LAUNCH_JSON));
    assert.equal(
        generateCursorAdapter(root, VARS).some((file) => file.path.endsWith('launch.json')),
        false,
    );
});

test('the launch config runs vite through the package manager that leads pmRunDev', () => {
    const root = kitRoot();
    const configFor = (pmRunDev) => {
        const file = generateClaudeAdapter(root, { ...VARS, pmRunDev }).find((f) => f.path === CLAUDE_LAUNCH_JSON);
        return JSON.parse(file.content).configurations[0];
    };
    const flags = ['--port', '5173', '--strictPort', '--no-open'];

    assert.deepEqual(configFor('npm run dev'), {
        name: 'test-game-dev',
        runtimeExecutable: 'npm',
        runtimeArgs: ['exec', '--', 'vite', ...flags],
        port: 5173,
        autoPort: false,
    });
    assert.deepEqual(configFor('pnpm run dev').runtimeArgs, ['exec', 'vite', ...flags]);
    assert.deepEqual(configFor('yarn dev').runtimeArgs, ['vite', ...flags]);
    assert.deepEqual(configFor('bun run dev').runtimeArgs, ['x', 'vite', ...flags]);
    assert.equal(configFor('mystery run dev').runtimeExecutable, 'npm', 'an unknown manager falls back to npm');
});

test('every file the kit emits classifies as kit-owned or shared, except the user-owned launch config', () => {
    const root = kitRoot();
    const emitted = [
        agentsFile(root),
        ...collectDocs(root),
        ...generateClaudeAdapter(root, VARS),
        ...generateCursorAdapter(root, VARS),
        ...generateAntigravityAdapter(root, VARS),
        ...generateSharedSkills(root, VARS),
    ];

    assert.ok(emitted.length > 0, 'expected the kit to emit at least one file');

    for (const file of emitted) {
        if (file.path === CLAUDE_LAUNCH_JSON) {
            continue;
        }

        assert.notEqual(
            classifyFile(file.path),
            'user-owned',
            `${file.path} classifies user-owned, so sync would never regenerate it`,
        );
    }
});

test('the Zed tool_permissions snippet in docs/zed.md is valid JSON that denies lock files and .env but not .env.example', () => {
    const body = zedDoc().match(/```json\n([\s\S]*?)\n```/)?.[1];
    assert.ok(body, 'docs/zed.md should carry a json snippet');

    const { edit_file, write_file } = JSON.parse(body).agent.tool_permissions.tools;
    const denies = (rules, path) => rules.always_deny.some(({ pattern }) => new RegExp(pattern, 'i').test(path));

    for (const rules of [edit_file, write_file]) {
        for (const path of ['pnpm-lock.yaml', 'yarn.lock', 'src/.env', '.env.local']) {
            assert.ok(denies(rules, path), `${path} should be denied`);
        }

        for (const path of ['.env.example', 'src/game.js']) {
            assert.ok(!denies(rules, path), `${path} should be allowed`);
        }
    }
});

test('the Zed tool_permissions snippet in docs/zed.md denies checkout and switch forms that discard work (BT-617)', () => {
    const body = zedDoc().match(/```json\n([\s\S]*?)\n```/)?.[1];
    assert.ok(body, 'docs/zed.md should carry a json snippet');

    const { terminal } = JSON.parse(body).agent.tool_permissions.tools;
    const denies = (command) => terminal.always_deny.some(({ pattern }) => new RegExp(pattern).test(command));

    for (const command of [
        'git checkout -- src/game.js',
        'git checkout .',
        'git checkout HEAD -- x',
        'git checkout -f main',
        'git switch --force main',
        'git switch --discard-changes main',
        'git checkout src/game.js',
        "git checkout 'src/game.js'",
        'git checkout HEAD src/',
        "git checkout '*'",
    ]) {
        assert.ok(denies(command), `${command} should be denied`);
    }

    for (const command of [
        'git checkout main',
        'git checkout -b feat',
        'git checkout --track origin/feature',
        'git checkout feature/sprites',
        'git checkout main && cat notes.txt',
        'git checkout main && rm -f build.log',
        'git checkout main && git diff -- src',
        'git switch main',
    ]) {
        assert.ok(!denies(command), `${command} should be allowed`);
    }
});

test('the Zed tool_permissions snippet in docs/zed.md denies every hard reset form the guard core denies (BT-641)', () => {
    const body = zedDoc().match(/```json\n([\s\S]*?)\n```/)?.[1];
    assert.ok(body, 'docs/zed.md should carry a json snippet');

    const { terminal } = JSON.parse(body).agent.tool_permissions.tools;
    const denies = (command) => terminal.always_deny.some(({ pattern }) => new RegExp(pattern).test(command));

    for (const command of [
        'git reset --hard',
        'git reset --hard HEAD~1',
        'git reset -q --hard',
        'git reset HEAD --hard',
        'git reset --har',
        'git reset --h',
        '(git reset --hard)',
        'echo $(git reset --hard)',
        'x=`git reset --hard`',
    ]) {
        assert.ok(denies(command), `${command} should be denied`);
    }

    for (const command of ['git reset --soft HEAD~1', 'git reset --help', 'git reset --merge', 'git reset --keep']) {
        assert.ok(!denies(command), `${command} should be allowed`);
    }
});

/**
 * The Zed snippet's terminal deny check, read from the first json block of the shipped docs/zed.md, matched the way
 * Zed matches: quotes and backslashes removed first (Zed's shell parser rebuilds each command from unquoted words),
 * and case ignored unless a rule sets `case_sensitive`.
 */
function zedTerminalDenies() {
    const body = zedDoc().match(/```json\n([\s\S]*?)\n```/)?.[1];
    assert.ok(body, 'docs/zed.md should carry a json snippet');

    const { terminal } = JSON.parse(body).agent.tool_permissions.tools;
    const rules = terminal.always_deny.map(
        ({ pattern, case_sensitive }) => new RegExp(pattern, case_sensitive ? '' : 'i'),
    );
    return (command) => rules.some((rule) => rule.test(command.replace(/['"\\]/g, '')));
}

test('the Zed tool_permissions snippet in docs/zed.md denies the BT-748 forms the guard case table leaves out', () => {
    const denies = zedTerminalDenies();

    // The guard core asks before a force push or a forced branch delete; the snippet only denies, so it denies those.
    for (const command of [
        'git checkout --fo main',
        'git switch --for main',
        'git checkout -2 Makefile',
        'git checkout --no-overlay main',
        'git push -f',
        'git push -uf origin main',
        'git push --force-with-lease',
        'git -C game checkout --for main',
        'git --no-pager push -f',
        'git -c core.pager=less push origin +main',
        'git --git-dir .git reset --hard',
        // Zed sees `-C my game reset --hard`: the value's end is lost with the quotes.
        'git -C "my game" reset --hard',
        'git branch -d -f old',
        'git branch -df old',
        'git branch --delete -f old',
        'git branch --force --delete old',
    ]) {
        assert.ok(denies(command), `${command} should be denied`);
    }

    for (const command of [
        'git checkout main',
        'git checkout -b leaf',
        'git switch --force-create feature',
        'git push origin main',
        'git push -u origin feat',
        'git push --follow-tags',
        // Zed ignores case by default; the branch rule sets `case_sensitive`, so `-d` is not read as `-D`.
        'git branch -d old',
        'git branch -f main origin/main',
        'git -C game status',
        'git stash pop',
        // `--no-pager` takes no value, so `grep` / `log` is the command and the later word only a search term.
        'git --no-pager grep -n restore',
        'git --no-pager log --grep reset --hard',
    ]) {
        assert.ok(!denies(command), `${command} should be allowed`);
    }
});

test('the Zed tool_permissions snippet in docs/zed.md denies every command the guard core denies or asks about (BT-748)', () => {
    const denies = zedTerminalDenies();

    for (const [command, expected] of SHELL_CASES) {
        if (expected === 'allow') {
            continue;
        }

        assert.ok(
            denies(command),
            `${JSON.stringify(command)} is ${expected} in the guard core, so the snippet should deny it`,
        );
    }
});
