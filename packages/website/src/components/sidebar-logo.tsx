import styles from './sidebar-logo.module.css';

export function SidebarLogo() {
    // loading="lazy" keeps React 19 from hoisting a head preload per img (BT-915). The theme variant hidden by CSS is not fetched until a toggle.
    return (
        <span className={styles.wrapper}>
            <img
                src="/logo/favicon-light-32.png"
                alt="BLIT386"
                width={64}
                height={64}
                loading="lazy"
                className={styles.logoLight}
            />
            <img
                src="/logo/favicon-dark-32.png"
                alt="BLIT386"
                width={64}
                height={64}
                loading="lazy"
                className={styles.logoDark}
            />
        </span>
    );
}
