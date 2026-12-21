import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import styles from './BackLink.module.css';

/** The back link above a title: a chevron pointing right (back in RTL) and the text (VEHICLE_SCREENS §1). */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className={styles.back} to={to}>
      <ChevronRight size={16} aria-hidden="true" />
      {children}
    </Link>
  );
}
