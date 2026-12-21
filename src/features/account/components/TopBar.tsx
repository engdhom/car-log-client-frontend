import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@carlog/ui-package';
import { useAppSelector } from '../../../app/hooks';
import { BrandLockup } from '../../../shared/layout/BrandLockup';
import { selectIsSignedIn } from '../accountSelectors';
import { AccountMenu } from './AccountMenu';
import styles from './TopBar.module.css';

/** Top bar: account menu when signed in, sign-in and create-account buttons when signed out (ACCOUNT_SCREENS §1.2, §2.8). */
export function TopBar() {
  const isSignedIn = useAppSelector(selectIsSignedIn);
  const navigate = useNavigate();
  return (
    <header className={styles.bar}>
      <Link to="/" className={styles.home}><BrandLockup /></Link>
      {isSignedIn ? (
        <AccountMenu />
      ) : (
        <div className={styles.guestActions}>
          <Button variant="tertiary" size="sm" onClick={() => navigate('/login')}>تسجيل الدخول</Button>
          <Button size="sm" onClick={() => navigate('/register')}>إنشاء حساب</Button>
        </div>
      )}
    </header>
  );
}
