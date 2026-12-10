/** Reserves the table-of-contents column on a page without one, so its middle column is as wide as a doc page's. */
export function TocFiller() {
    return <div className="hidden xl:layout:[--fd-toc-width:268px]" />;
}
