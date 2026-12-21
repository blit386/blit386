// Rehype plugin that packs the content of every Twoslash popup into one string (#1312).
//
// A popup is closed on load, but as MDX its content still ships as React elements in the page's RSC payload, about 140
// bytes for every highlighted token, and React reads all of it at startup. As a string it is a fraction of the size,
// each distinct one ships once per page, and nothing reads it until the popup opens.
// `src/components/twoslash-popup.tsx` turns it back into elements.
//
// Format, a manual-sync hazard with that file's `PackedNode`: a node is a string (text) or an array.
// - `["#b31d28#F97583", ...children]`: a highlighted token, a `span` with its light and dark color.
// - `["p", 0, ...children]` or `["a", { "href": "..." }, ...children]`: any other element and its React props.

/**
 * The parts of a hast node read here.
 *
 * @typedef {{
 *     type: string;
 *     tagName?: string;
 *     value?: string;
 *     properties?: Record<string, unknown>;
 *     children?: HastNode[];
 *     data?: unknown;
 * }} HastNode
 */

const TOKEN_STYLE = /^--shiki-light:(#[0-9a-f]{3,8});--shiki-dark:(#[0-9a-f]{3,8});?$/i;

// The hast spelling of a property on the left, React's on the right. Only the ones Shiki writes in HTML spelling.
/** @type {Record<string, string>} */
const REACT_NAMES = { class: 'className', tabindex: 'tabIndex' };

/**
 * @param {string} style Inline CSS as Shiki writes it, with no `;` inside a value.
 * @returns {Record<string, string>}
 */
function parseStyle(style) {
    return Object.fromEntries(
        style
            .split(';')
            .filter((part) => part.trim() !== '')
            .map((part) => {
                const colon = part.indexOf(':');
                const name = part.slice(0, colon).trim();

                return [
                    // React wants `fontStyle`, but a custom property as it is.
                    name.startsWith('--') ? name : name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()),
                    part.slice(colon + 1).trim(),
                ];
            }),
    );
}

/**
 * @param {Record<string, unknown>} properties Properties of a hast element.
 * @returns {Record<string, unknown> | 0}
 */
function toReactProps(properties) {
    const props = Object.entries(properties).map(([name, value]) => [
        REACT_NAMES[name] ?? name,
        name === 'style' ? parseStyle(String(value)) : Array.isArray(value) ? value.join(' ') : value,
    ]);

    return props.length === 0 ? 0 : Object.fromEntries(props);
}

/**
 * @param {HastNode} node A node inside a popup.
 * @returns {unknown} The packed node, or `undefined` for a comment, which renders nothing.
 */
function packNode(node) {
    if (node.type === 'text') {
        return node.value;
    }

    if (node.type === 'comment') {
        return undefined;
    }

    // Stops the build rather than losing part of a popup unnoticed.
    if (node.type !== 'element') {
        throw new Error(`Cannot pack a "${node.type}" node inside a Twoslash popup.`);
    }

    const children = packNodes(node.children ?? []);
    const properties = node.properties ?? {};
    const token =
        node.tagName === 'span' && Object.keys(properties).length === 1 && TOKEN_STYLE.exec(String(properties.style));

    return token ? [`${token[1]}${token[2]}`, ...children] : [node.tagName, toReactProps(properties), ...children];
}

/**
 * @param {HastNode[]} nodes
 * @returns {unknown[]}
 */
function packNodes(nodes) {
    return nodes.map(packNode).filter((node) => node !== undefined);
}

// The module-level array each MDX file with popups gets. The name only has to be unique in that module.
const TREES_NAME = '_popupTrees';

/**
 * The estree of `const _popupTrees = [{ json: '...' }, ...]`, as MDX wants it for top-level code.
 *
 * @param {string[]} trees
 * @returns {HastNode}
 */
function declareTrees(trees) {
    const elements = trees.map((json) => ({
        type: 'ObjectExpression',
        properties: [
            {
                type: 'Property',
                kind: 'init',
                method: false,
                shorthand: false,
                computed: false,
                key: { type: 'Identifier', name: 'json' },
                value: { type: 'Literal', value: json },
            },
        ],
    }));
    const declaration = {
        type: 'VariableDeclaration',
        kind: 'const',
        declarations: [
            {
                type: 'VariableDeclarator',
                id: { type: 'Identifier', name: TREES_NAME },
                init: { type: 'ArrayExpression', elements },
            },
        ],
    };

    return {
        type: 'mdxjsEsm',
        value: '',
        data: { estree: { type: 'Program', sourceType: 'module', body: [declaration] } },
    };
}

/**
 * The estree of `_popupTrees[index]`.
 *
 * @param {number} index
 */
function treeReference(index) {
    const expression = {
        type: 'MemberExpression',
        computed: true,
        optional: false,
        object: { type: 'Identifier', name: TREES_NAME },
        property: { type: 'Literal', value: index },
    };

    return { type: 'Program', sourceType: 'module', body: [{ type: 'ExpressionStatement', expression }] };
}

/**
 * Moves the children of every `PopupContent` into its `tree` prop, a `{ json }` object. Equal popups of a page share one
 * object, and React writes an object it has already sent as a short reference, so each distinct popup ships once.
 *
 * It must run after `rehypeCode`, which fills in some popup code blocks only once their language has loaded;
 * `rehypePlugins` do.
 *
 * @returns {(tree: HastNode) => void}
 */
export function rehypePackPopups() {
    return (root) => {
        /** @type {Map<string, number>} */
        const indexes = new Map();

        const visit = (/** @type {HastNode} */ node) => {
            if (node.tagName !== 'PopupContent') {
                node.children?.forEach(visit);

                return;
            }

            const json = JSON.stringify(packNodes(node.children ?? []));
            const index = indexes.get(json) ?? indexes.size;
            indexes.set(json, index);

            const props = Object.entries(toReactProps(node.properties ?? {}) || {});
            const value = { type: 'mdxJsxAttributeValueExpression', value: '', data: { estree: treeReference(index) } };

            // An object prop needs a JSX node: a plain element's properties can only hold strings.
            Object.assign(node, {
                type: 'mdxJsxTextElement',
                name: node.tagName,
                attributes: [
                    ...props.map(([name, prop]) => ({ type: 'mdxJsxAttribute', name, value: prop })),
                    { type: 'mdxJsxAttribute', name: 'tree', value },
                ],
                children: [],
            });
            delete node.tagName;
            delete node.properties;
        };

        visit(root);

        if (indexes.size > 0) {
            root.children?.unshift(declareTrees([...indexes.keys()]));
        }
    };
}
