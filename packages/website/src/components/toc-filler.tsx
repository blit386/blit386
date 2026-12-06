/** Reserves the table-of-contents column on a page without one, so its middle column is as wide as a doc page's. */
// The 268px is repeated as `--home-toc-reserve` in `home-layout.module.css`, which the homepage column lines up with.
export function TocFiller() {
    return <div className="hidden xl:layout:[--fd-toc-width:268px]" />;
}
