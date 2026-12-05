import { readdirSync, readFileSync } from 'node:fs';
import type { Root } from 'fumadocs-core/page-tree';
import { describe, expect, it } from 'vitest';
import { addAllPostsLink } from './blog-menu';

const post = (n: number) => ({ type: 'page' as const, name: `Post ${n}`, url: `/blog/post-${n}` });

const tree: Root = {
    name: 'root',
    children: [
        {
            type: 'folder',
            name: 'Blog',
            index: { type: 'page', name: 'Blog', url: '/blog' },
            children: [1, 2, 3, 4].map(post),
        },
        { type: 'folder', name: 'Docs', children: [1, 2].map(post) },
    ],
};

const urls = (node: Root['children'][number] | undefined) =>
    node?.type === 'folder' ? node.children.map((child) => (child.type === 'page' ? child.url : child.type)) : [];

const read = (path: string) => readFileSync(new URL(`../content/blog/${path}`, import.meta.url), 'utf8');

describe('addAllPostsLink', () => {
    it('keeps every post and links to the index after them', () => {
        const [blog, docs] = addAllPostsLink(tree).children;

        expect(urls(blog)).toEqual([1, 2, 3, 4].map((n) => post(n).url).concat('/blog#all'));
        expect(urls(docs)).toHaveLength(2);
    });

    it('leaves the source tree whole', () => {
        addAllPostsLink(tree);

        expect(urls(tree.children[0])).toHaveLength(4);
    });
});

describe('content/blog/meta.json', () => {
    it('lists every post, so none is missing from the menu', () => {
        const { pages } = JSON.parse(read('meta.json')) as { pages: string[] };
        const files = readdirSync(new URL('../content/blog/', import.meta.url)).filter((file) => file.endsWith('.mdx'));

        expect(pages.map((slug) => `${slug}.mdx`).sort()).toEqual(files.sort());
    });

    it('lists posts newest first, which is what the left menu shows', () => {
        const { pages } = JSON.parse(read('meta.json')) as { pages: string[] };
        const dates = pages.map((slug) => /^date: (\S+)$/m.exec(read(`${slug}.mdx`))?.[1]);

        expect(dates).not.toContain(undefined);
        expect(dates).toEqual([...dates].sort().reverse());
    });
});
