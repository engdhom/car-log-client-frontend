import { RefreshCw } from 'lucide-react';
import { Button } from '@carlog/ui-package';
import { formatDate } from '../../../shared/utils/dates';
import { CODE_HINT, CODE_NOT_SHOWN_AGAIN, validUntil } from '../vehicleMessages';
import styles from './TransferCode.module.css';

/** The code card on a sold vehicle waiting for its buyer. It never shows the code (D-76, VEHICLE_SCREENS §2.9). */
export function TransferCodeCard({ expiresAt, onNewCode }: { expiresAt: string; onNewCode: () => void }) {
  return (
    <section className={styles.card} aria-labelledby="transfer-code-title">
      <div className={styles.cardHead}>
        <div>
          <h2 id="transfer-code-title" className={styles.cardTitle}>رمز النقل</h2>
          <p className={styles.cardSub}>{validUntil(formatDate(expiresAt))}</p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onNewCode}>رمز جديد</Button>
      </div>
      <div className={styles.masked}>
        <span className={styles.dots} dir="ltr" aria-hidden="true">•••• ••••</span>
        <span>{CODE_NOT_SHOWN_AGAIN}</span>
      </div>
      <p className={styles.hint}>{CODE_HINT}</p>
    </section>
  );
}
