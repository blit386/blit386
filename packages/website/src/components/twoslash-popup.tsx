'use client';

import Link from 'fumadocs-core/link';
import { PopupContent } from 'fumadocs-twoslash/ui';
import { CodeBlock, Pre } from 'fumadocs-ui/components/codeblock';
import { type ComponentProps, createElement, type ElementType, Fragment, type ReactNode } from 'react';

/** A node packed by `scripts/twoslash-popup-tree.mjs`, which documents the format. */
type PackedNode =
    | string
    | [tokenColors: string, ...PackedNode[]]
    | [tag: string, Record<string, unknown> | 0, ...PackedNode[]];

/** An object, not a bare string, so that React sends popups with the same content only once. */
export interface PackedTree {
    json: string;
}

// The same components `defaultMdxComponents` gives these two tags. The page's own `a` also resolves relative links, which
// popups do not have: their links come from JSDoc and are absolute.
const COMPONENTS: Record<string, ElementType> = {
    a: Link,
    pre: ({ children, ...props }: ComponentProps<typeof CodeBlock>) => (
        <CodeBlock {...props}>
            <Pre>{children}</Pre>
        </CodeBlock>
    ),
};

function unpack(node: PackedNode): ReactNode {
    if (typeof node === 'string') return node;

    const [tag, ...rest] = node;

    if (tag.startsWith('#')) {
        const [, light, dark] = tag.split('#');
        const style = { '--shiki-light': `#${light}`, '--shiki-dark': `#${dark}` };

        return createElement('span', { style }, ...(rest as PackedNode[]).map(unpack));
    }

    const [props, ...children] = rest as [Record<string, unknown> | 0, ...PackedNode[]];

    return createElement(COMPONENTS[tag] ?? tag, props || null, ...children.map(unpack));
}

/** The popup's body. A component of its own, so the tree is only parsed once the popup opens and mounts it. */
export function PopupTree({ tree }: { tree: PackedTree }) {
    return createElement(Fragment, null, ...(JSON.parse(tree.json) as PackedNode[]).map(unpack));
}

/** `PopupContent` with its children packed in `tree`. It sits flush against its token: 1px overlap, no gap to cross. */
export function TwoslashPopupContent({ tree, ...props }: ComponentProps<typeof PopupContent> & { tree: PackedTree }) {
    return (
        <PopupContent {...props} sideOffset={-1}>
            <PopupTree tree={tree} />
        </PopupContent>
    );
}
