import type { Folder, Root } from 'fumadocs-core/page-tree';

/** Manual-sync: `pagesIndex` in `content/blog/meta.json` and the `/blog` selectors in `left-menu.css`. */
export const BLOG_URL = '/blog';

/**
 * The page tree as the left menu draws it: the Blog folder gains a link to the index. Every post stays in the tree so
 * the current one can be highlighted; `left-menu.css` hides all but the newest three (the order of `content/blog/meta.json`)
 * and the current one. Only for layouts; `/llms.txt` is built from the source tree.
 */
export function addAllPostsLink(tree: Root): Root {
    return {
        ...tree,
        children: tree.children.map((node) =>
            node.type === 'folder' && node.index?.url === BLOG_URL ? withLink(node) : node,
        ),
    };
}

function withLink(blog: Folder): Folder {
    return {
        ...blog,
        // The hash keeps this entry from being highlighted along with the Blog header on the index itself.
        children: [
            ...blog.children,
            { type: 'page', $id: 'blog-all-posts', name: 'All blog posts', url: `${BLOG_URL}#all` },
        ],
    };
}
