// @ts-nocheck
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * True when the module at `moduleUrl` is the script node was started with. Both sides go through `realpathSync`:
 * node resolves symlinks for `import.meta.url` but not for `process.argv[1]`, so a symlinked path (`/tmp` on macOS,
 * a linked worktree) made the raw comparison false and the script exited 0 having done nothing (BT-918).
 *
 * @param {string} moduleUrl The caller's `import.meta.url`.
 * @returns {boolean}
 */
export const isMainModule = (moduleUrl) => {
    const entry = process.argv[1];

    if (!entry) {
        return false;
    }

    return realpathSync(entry) === realpathSync(fileURLToPath(moduleUrl));
};
