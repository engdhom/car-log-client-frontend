import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button, Dialog } from '@carlog/ui-package';
import { copyText } from '../../../shared/utils/clipboard';
import { formatDate } from '../../../shared/utils/dates';
import type { TransferCode } from '../vehicles.types';
import { CODE_HINT, CODE_SHOWN_ONCE, codeDialogBody, codeDialogTitle } from '../vehicleMessages';
import styles from './TransferCode.module.css';

const COPIED_FOR_MILLISECONDS = 2000;

/** «4821 7305»: two groups of 4. */
const groupCode = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;

/**
 * The transfer code, shown once right after «تم بيعها» or «رمز جديد» (D-76, VEHICLE_SCREENS §2.9).
 * It closes only with «تم»: Esc and the backdrop do nothing, so the code is not lost by accident.
 */
export function OneTimeCodeDialog({ code, vehicleName, onDone }: { code: TransferCode | null; vehicleName: string; onDone: () => void }) {
  const [isCopied, setIsCopied] = useState(false);
  const copyButton = useRef<HTMLButtonElement>(null);
  const codeText = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isCopied) return;
    const timer = window.setTimeout(() => setIsCopied(false), COPIED_FOR_MILLISECONDS);
    return () => window.clearTimeout(timer);
  }, [isCopied]);

  async function copy() {
    if (!code) return;
    if (await copyText(code.transferCode)) {
      setIsCopied(true);
      return;
    }
    // The browser refused to copy: select the code so the user can copy it themselves.
    const selection = window.getSelection();
    if (codeText.current && selection) selection.selectAllChildren(codeText.current);
  }

  return (
    <Dialog
      open={code !== null}
      title={code ? codeDialogTitle(vehicleName) : ''}
      onClose={() => undefined}
      width="wide"
      initialFocus={copyButton}
      actions={<Button fullWidth onClick={() => { setIsCopied(false); onDone(); }}>تم</Button>}
    >
      {code && (
        <div className={styles.dialogBody}>
          <p className={styles.text}>{codeDialogBody(formatDate(code.transferCodeExpiresAt))}</p>
          <div className={styles.codeRow}>
            <span ref={codeText} className={styles.code} dir="ltr">{groupCode(code.transferCode)}</span>
            <Button ref={copyButton} variant="secondary" size="sm" icon={isCopied ? Check : Copy}
              className={isCopied ? styles.copied : undefined} onClick={() => void copy()}>
              {isCopied ? 'تم النسخ' : 'نسخ'}
            </Button>
          </div>
          <p className={styles.hint}>{CODE_HINT} <b>{CODE_SHOWN_ONCE}</b></p>
        </div>
      )}
    </Dialog>
  );
}
