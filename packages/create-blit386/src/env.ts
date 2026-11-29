/**
 * Environment guards for the scaffolder.
 *
 * Two checks run before any prompt: the Node version must meet the engine floor, and the wizard only starts when a
 * real interactive terminal is attached. Without one, `detectCallingAgents` names the AI assistant running this
 * process, if any. All are pure helpers here so they can be unit-tested without spawning the CLI. The CLI wiring lives
 * in index.ts.
 */

import { fileURLToPath } from 'node:url';

import { AGENT_KINDS, type AgentKind, compareVersions, nodeFloor } from '@blit386/kit/adapters';

/**
 * Minimum Node.js version the engine (and therefore a scaffolded game) supports: this package's own `engines.node`
 * floor, read at runtime so the friendly check cannot drift from the floor npm enforces. `dist/` sits one level below
 * the package root, both in the repo and once published. Generated games get it as their `engines.node` too.
 */
export const NODE_FLOOR = nodeFloor(fileURLToPath(new URL('..', import.meta.url)));

/** True when `current` is greater than or equal to `floor`, compared part by part (pre-release tags ignored). */
export function meetsNodeFloor(current: string, floor: string = NODE_FLOOR): boolean {
    return compareVersions(current, floor) >= 0;
}

/** True only when both stdin and stdout are TTYs, i.e. a human can answer prompts. */
export function isInteractive(): boolean {
    return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}

/**
 * The variable each AI assistant sets in the shell its agent runs commands in, from that assistant's own docs or source
 * (checked 2026-11-25). Antigravity and Zed set none that could be confirmed, so they are only reachable through
 * `--agent`.
 */
const AGENT_ENV_MARKERS: Partial<Record<AgentKind, (env: NodeJS.ProcessEnv) => boolean>> = {
    // code.claude.com/docs/en/env-vars. IDE extensions also set it in human terminals, but those are TTYs.
    claude: (env) => env.CLAUDECODE === '1',

    // cursor.com/docs/agent/terminal (the docs do not state the value).
    cursor: (env) => Boolean(env.CURSOR_AGENT),

    // openai/codex protocol/src/shell_environment.rs.
    codex: (env) => Boolean(env.CODEX_THREAD_ID),

    // microsoft/vscode aiAgentEnv.ts (agent mode) and the github/copilot-cli changelog.
    copilot: (env) => env.COPILOT_AGENT === '1' || env.COPILOT_CLI === '1',

    // google-gemini/gemini-cli shellExecutionService.ts.
    gemini: (env) => env.GEMINI_CLI === '1',

    // opencode packages/core/src/tool/plugin/shell.ts.
    opencode: (env) => env.OPENCODE === '1',
};

/**
 * The AI assistants whose agent appears to be running this process, in `AGENT_KINDS` order. Always empty under CI: a
 * CI job cannot be told apart from an agent by the missing TTY alone, and it must never get assistant files unasked.
 */
export function detectCallingAgents(env: NodeJS.ProcessEnv = process.env): AgentKind[] {
    if (env.CI) {
        return [];
    }
    return AGENT_KINDS.filter((kind) => AGENT_ENV_MARKERS[kind]?.(env) ?? false);
}

/** What `npmKeptFlags` recovered. */
export interface KeptFlags {
    ts: boolean;
    noInstall: boolean;
    noGit: boolean;

    /** The `--agent` names, comma-separated. An empty name means `--agent` came with nothing after it. */
    agent?: string;

    /** The positionals that are not assistant names npm left behind: the folder first, when one was given. */
    positionals: string[];
}

/** How npm spells a boolean setting in an `npm_config_*` variable. */
const NPM_TRUE = 'true';
const NPM_FALSE = 'false';

/** True when every comma-separated part of `value` names an assistant. */
function isAgentList(value: string): boolean {
    return value.split(',').every((name) => (AGENT_KINDS as readonly string[]).includes(name.trim()));
}

/**
 * The scaffolder flags npm kept for itself. `npm create blit386 my-game --ts`, with no `--` before the flags, never
 * passes `--ts` on: npm 10 and 11 read every flag as their own config and hand it over as an `npm_config_*` variable
 * instead (npm 12 stops with an "Unknown cli flags" error, and pnpm, yarn, and bun pass flags through). `--no-git`
 * arrives as `git=false` and `--no-install` as an empty `install`. `--agent=claude` carries the name itself, but
 * `--agent claude` arrives as `agent=true` with the name left behind among the positionals, and a repeated flag as
 * its values joined by a blank line. Each `true` takes the last positional that names assistants, so the folder can
 * come before or after the flag, and a folder that happens to be called `claude` stays the folder when a name follows
 * it. `--yes` is not recovered: `npm_config_yes` is also npm's own "install without asking" (`npx -y`), which must
 * not skip the wizard.
 */
export function npmKeptFlags(env: NodeJS.ProcessEnv, positionals: readonly string[]): KeptFlags {
    const rest = [...positionals];
    const names = (env.npm_config_agent ?? '')
        .split('\n\n')
        .filter((value) => value !== '')
        .map((value) => {
            if (value !== NPM_TRUE) {
                return value;
            }

            const index = rest.map(isAgentList).lastIndexOf(true);

            return index === -1 ? '' : rest.splice(index, 1).join('');
        });

    return {
        ts: env.npm_config_ts === NPM_TRUE,
        noInstall: env.npm_config_install === '' || env.npm_config_install === NPM_FALSE,
        noGit: env.npm_config_git === NPM_FALSE,
        ...(names.length > 0 ? { agent: names.join(',') } : {}),
        positionals: rest,
    };
}

/** Characters Windows refuses in a file or folder name. A game folder with one could never be opened there. */
const WINDOWS_FORBIDDEN_NAME = /[<>:"|?*\\]/;

/** Names Windows keeps for devices, with or without an extension: a folder called `aux` cannot be opened there. */
const WINDOWS_DEVICE_NAME = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\..*)?$/i;

/**
 * Why `name` cannot be a game folder's name, or null when it can. Checked on every platform, so a game made on macOS
 * can still be cloned on Windows, and so Windows users get a sentence in place of a raw `ENOENT ... mkdir`.
 */
export function folderNameProblem(name: string): string | null {
    if (WINDOWS_FORBIDDEN_NAME.test(name)) {
        return 'it has a character Windows does not allow in folder names (one of < > : " | ? * \\)';
    }

    if (/[. ]$/.test(name)) {
        return 'Windows folder names cannot end with a dot or a space';
    }

    if (WINDOWS_DEVICE_NAME.test(name)) {
        return 'Windows keeps that name for itself';
    }

    return null;
}

/** Wrap a path in double quotes when it contains whitespace, so a pasted `cd` line works in sh, cmd and PowerShell. */
export function quoteIfSpaced(path: string): string {
    return /\s/.test(path) ? `"${path}"` : path;
}
