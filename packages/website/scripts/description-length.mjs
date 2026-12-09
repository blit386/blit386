/** Meta descriptions stay within 70-160 characters (BT-898). The one definition of the ceiling: sync-kit-pages.mjs,
 * src/components/blog-page-meta.tsx and scripts/__tests__/page-description-length.test.mjs import it; older tests
 * still hard-code 160. */
export const DESCRIPTION_MAX_LENGTH = 160;
