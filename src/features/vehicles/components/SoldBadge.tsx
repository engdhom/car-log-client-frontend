import { Tag } from 'lucide-react';
import styles from './SoldBadge.module.css';

/** «مبيعة» next to a sold vehicle's name (FR-9, FR-14). */
export function SoldBadge() {
  return <span className={styles.badge}><Tag size={14} aria-hidden="true" />مبيعة</span>;
}
