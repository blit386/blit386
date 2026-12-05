import { SidebarLogo } from './sidebar-logo';
import { SidebarSocials } from './sidebar-socials';

/** The left menu, shared by the docs layout (`press.config.tsx`), the blog and the homepage. */
export const DOCS_SIDEBAR_PROPS = {
    nav: { title: <SidebarLogo /> },
    sidebar: { collapsible: false, footer: <SidebarSocials /> },
};
