/**
 * What the left menu does around a folder that holds the current page. Plain DOM code, apart from the React shell in
 * `components/folder-collapse-nav.tsx`, so it can be tested.
 */

/** Marks a left-menu folder that holds the current page. Manual-sync: `left-menu.css` matches this attribute by name. */
export const HOLDS_CURRENT = 'data-holds-current';

// The library's own ids and attributes, which `left-menu.css` also matches by name.
const DESKTOP_SIDEBAR = '#nd-sidebar';
const SIDEBARS = `${DESKTOP_SIDEBAR}, #nd-sidebar-mobile`;
const FOLDER_CONTENT = '[data-state][id]';
const CURRENT_LINK = 'a[data-active="true"]';

/** The path a marked folder covers: its own page, or for a folder without one, the directory of the page being read. */
export function folderScope(href: string | null | undefined, pathname: string): string {
    return href ?? pathname.replace(/\/$/, '').replace(/\/[^/]*$/, '');
}

export function isWithin(pathname: string, scope: string): boolean {
    return pathname === scope || pathname.startsWith(`${scope}/`);
}

/**
 * Marks every folder around the current page's link with `HOLDS_CURRENT`, storing the path it covers. The library
 * unmounts a closed folder's content, so once it closes, `left-menu.css` can no longer find the link and colors the parents
 * by this mark instead.
 */
function markCurrentFolders(content: Element, pathname: string): void {
    const current = content.querySelector(CURRENT_LINK);
    const sidebar = current?.closest(SIDEBARS);

    for (let node = current?.parentElement; node && node !== sidebar; node = node.parentElement) {
        if (node.matches(FOLDER_CONTENT)) {
            const href = node.previousElementSibling?.getAttribute('href');

            node.parentElement?.setAttribute(HOLDS_CURRENT, folderScope(href, pathname));
        }
    }
}

/**
 * A folder the library leaves closed on navigation (one closed on its own page, or one with `defaultOpen`) hides the
 * current link, so the folders whose page covers the new path are marked from their URLs.
 */
function markClosedAround(root: ParentNode, pathname: string): void {
    const around = [...root.querySelectorAll(`:is(${SIDEBARS}) a[href]`)].filter(
        (link) =>
            link.nextElementSibling?.matches(FOLDER_CONTENT) && isWithin(pathname, link.getAttribute('href') ?? ''),
    );

    if (around.some((link) => link.nextElementSibling?.getAttribute('data-state') === 'closed')) {
        for (const link of around) {
            link.parentElement?.setAttribute(HOLDS_CURRENT, link.getAttribute('href') ?? '');
        }
    }
}

/** Brings the marks up to date after navigating to `pathname`. */
export function updateMarks(root: ParentNode, pathname: string): void {
    for (const folder of root.querySelectorAll(`[${HOLDS_CURRENT}]`)) {
        if (!isWithin(pathname, folder.getAttribute(HOLDS_CURRENT) ?? '')) {
            folder.removeAttribute(HOLDS_CURRENT);
        }
    }

    markClosedAround(root, pathname);
}

/**
 * Handles a click in the left menu before the library does: marks the folders around the current page, and returns the
 * folder page to open when the click collapses a desktop folder that holds the page being read.
 */
export function handleMenuClick(target: Element, pathname: string): string | undefined {
    const header = target.closest(`:is(${SIDEBARS}) :is(a, button)`);
    const content = header?.nextElementSibling;

    if (!header || content?.getAttribute('data-state') !== 'open') {
        return undefined;
    }

    markCurrentFolders(content, pathname);

    const href = header.getAttribute('href');

    // Only the chevron closes a folder that has a page; its title navigates.
    const opens =
        href &&
        header.closest(DESKTOP_SIDEBAR) &&
        target.closest('[data-icon]') &&
        // The URL alone is not enough: `/blog/tags` is under `/blog` but is not in the Blog folder.
        content.querySelector(`${CURRENT_LINK}, [${HOLDS_CURRENT}]`) &&
        pathname.startsWith(`${href}/`) &&
        header.getAttribute('data-active') !== 'true';

    return opens ? href : undefined;
}
