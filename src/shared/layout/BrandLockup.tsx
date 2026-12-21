import styles from './BrandLockup.module.css';

/** The CarLog mark (design/identity/logo/carlog-mark.svg). Logo colours are fixed by the identity. */
export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <rect width="100" height="100" rx="24" fill="#0B2545" />
      <path d="M26 84 C26 58 74 62 74 38" fill="none" stroke="#FFFFFF" strokeWidth="15" strokeLinecap="round" />
      <path d="M26 84 C26 58 74 62 74 38" fill="none" stroke="#0B2545" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="5 6" />
      <circle cx="74" cy="25" r="10" fill="#F5A524" />
      <circle cx="74" cy="25" r="3.6" fill="#0B2545" />
    </svg>
  );
}

/** Mark + «CarLog» over «سجل المركبة». */
export function BrandLockup() {
  return (
    <span className={styles.lockup} aria-label="CarLog | سجل المركبة">
      <BrandMark />
      <span aria-hidden="true">
        <span className={styles.latin}>Car<span className={styles.log}>Log</span></span>
        <span className={styles.arabic}>سجل المركبة</span>
      </span>
    </span>
  );
}
