import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import styles from './AccountLayout.module.css';

/** Signed-in pages: top bar + centred column up to 1040; each page sets its own narrower width (ACCOUNT_SCREENS §1.2). */
export function AccountLayout() {
  return (
    <div className={styles.page}>
      <TopBar />
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  );
}
