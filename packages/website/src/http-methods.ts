// The two methods the static site serves. Shared by every plugin that branches on them, so a
// typo in one comparison cannot silently stop a branch from being taken.
export const HTTP_GET = 'GET';
export const HTTP_HEAD = 'HEAD';

export function isGetOrHead(method: string): boolean {
    return method === HTTP_GET || method === HTTP_HEAD;
}

// The endpoints that read a POST body (`/mcp`, `/bt/event`) need a declared content-length at or under this: 413 when
// over, 411 when missing.
export const MAX_BODY_BYTES = 64 * 1024;
