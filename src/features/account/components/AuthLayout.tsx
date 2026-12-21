import { Outlet } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import { Icon } from '@carlog/ui-package';
import { BrandLockup } from '../../../shared/layout/BrandLockup';
import styles from './AuthLayout.module.css';

const BRAND_POINTS = ['سجل كامل لكل مركبة', 'تذكير قبل مواعيد الصيانة', 'وثائقك محفوظة دائمًا'];

/** Sign in, create account, confirm email and reset password: form half + brand panel (ACCOUNT_SCREENS §1.1). */
export function AuthLayout() {
  return (
    <div className={styles.page}>
      <main className={styles.formHalf}>
        <div className={styles.logo}><BrandLockup /></div>
        <div className={styles.inner}>
          <Outlet />
        </div>
      </main>
      <aside className={styles.brandPanel} aria-hidden="true">
        <svg className={styles.decoration} viewBox="0 0 100 100">
          <path d="M26 84 C26 58 74 62 74 38" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="15" strokeLinecap="round" />
          <path d="M26 84 C26 58 74 62 74 38" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="1.2" strokeDasharray="5 6" />
          <circle cx="74" cy="25" r="10" fill="#F5A524" opacity=".85" />
          <circle cx="74" cy="25" r="3.6" fill="#0B2545" />
        </svg>
        <h2 className={styles.headline}>كل صيانة خطوة<br />على طريق مركبتك</h2>
        <p className={styles.line}>سجّل الصيانة والوثائق والتكاليف في مكان واحد، ونذكّرك قبل كل موعد.</p>
        <ul className={styles.points}>
          {BRAND_POINTS.map((point) => (
            <li key={point}><Icon icon={CircleCheck} size="md" className={styles.pointIcon} />{point}</li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
