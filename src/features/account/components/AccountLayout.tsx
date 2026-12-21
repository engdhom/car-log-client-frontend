import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import styles from './AccountLayout.module.css';

/** Profile and edit pages: top bar + centred column (ACCOUNT_SCREENS §1.2). */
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
