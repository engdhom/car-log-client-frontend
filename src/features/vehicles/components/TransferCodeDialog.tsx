import { useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Banner, Button, Dialog, OtpInput } from '@carlog/ui-package';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { generalNotice, type Notice } from '../../../shared/http/problemNotice';
import { toWesternDigits } from '../../../shared/utils/digits';
import {
  TRANSFER_STEP_BODY, TRANSFER_STEP_TITLE, fieldMessage, ruleMessage, transferCodeIncorrect, transferCodeLocked,
} from '../vehicleMessages';
import styles from './TransferCode.module.css';

const numberExtra = (problem: ApiProblem, name: string) => Number(problem.extras[name] ?? 0);

/** Answers that belong to the form, not to the code: the dialog closes and the form shows them. */
const isFormProblem = (problem: ApiProblem) =>
  ['PlateAlreadyYours', 'PlateRegisteredElsewhere', 'InvalidReference', 'SessionExpired'].includes(problem.code)
  || (problem.code === 'ValidationFailed' && !problem.fieldErrors.transferCode);

interface TransferCodeDialogProps {
  open: boolean;
  /** Sends the form again with the code: null on success. */
  submit: (transferCode: string) => Promise<ApiProblem | null>;
  /** A problem that belongs to the form, or null when the user cancelled. */
  onClose: (formProblem: ApiProblem | null) => void;
}

/**
 * The new owner's step (FR-14, VEHICLE_SCREENS §2.8): the plate is marked sold in another account, so the vehicle
 * is added only with the seller's 8-digit transfer code.
 */
export function TransferCodeDialog({ open, submit, onClose }: TransferCodeDialogProps) {
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [lockedMinutes, setLockedMinutes] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const boxesRef = useRef<HTMLDivElement>(null);
  // The dialog focuses its initialFocus after the boxes mount, so point it at the first box (VEHICLE_SCREENS §1).
  const firstBox = useMemo<RefObject<HTMLElement | null>>(
    () => ({ get current() { return boxesRef.current?.querySelector('input') ?? null; } }),
    [],
  );

  // «إضافة المركبة» stays disabled until the lock passes (5 wrong codes in 15 minutes).
  useEffect(() => {
    if (lockedMinutes === 0) return;
    const timer = window.setTimeout(() => { setLockedMinutes(0); setNotice(null); }, lockedMinutes * 60_000);
    return () => window.clearTimeout(timer);
  }, [lockedMinutes]);

  function reset() {
    setCode('');
    setCodeError(undefined);
    setNotice(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const digits = toWesternDigits(code).replace(/\s/g, '');
    if (!/^\d{8}$/.test(digits)) {
      setCodeError(ruleMessage('TransferCodeFormat'));
      firstBox.current?.focus();
      return;
    }
    setIsSending(true);
    setNotice(null);
    const problem = await submit(digits);
    setIsSending(false);
    if (!problem) {
      reset();
      return;
    }
    if (isFormProblem(problem)) {
      reset();
      onClose(problem);
      return;
    }
    if (problem.code === 'TransferCodeIncorrect') setCodeError(transferCodeIncorrect(numberExtra(problem, 'attemptsLeft')));
    else if (problem.code === 'ValidationFailed') setCodeError(fieldMessage(problem, 'transferCode'));
    else if (problem.code === 'TransferCodeLocked') {
      const minutes = Math.max(1, numberExtra(problem, 'retryAfterMinutes'));
      setLockedMinutes(minutes);
      setNotice({ tone: 'danger', text: transferCodeLocked(minutes) });
    } else setNotice(generalNotice(problem));
    // Sending disabled the boxes, so focus went to body: bring it back to the code.
    window.requestAnimationFrame(() => firstBox.current?.focus());
  }

  function cancel() {
    if (isSending) return;
    reset();
    onClose(null);
  }

  return (
    <Dialog
      open={open}
      title={TRANSFER_STEP_TITLE}
      onClose={cancel}
      width="wide"
      initialFocus={firstBox}
      actions={(
        <>
          <Button type="submit" form="transfer-code-form" loading={isSending} disabled={lockedMinutes > 0}>
            {isSending ? 'جارٍ الإضافة' : 'إضافة المركبة'}
          </Button>
          <Button variant="secondary" disabled={isSending} onClick={cancel}>إلغاء</Button>
        </>
      )}
    >
      <form id="transfer-code-form" className={styles.dialogBody} onSubmit={handleSubmit} noValidate>
        <p className={styles.text}>{TRANSFER_STEP_BODY}</p>
        <div ref={boxesRef}>
          <OtpInput label="رمز النقل" value={code} disabled={isSending}
            onChange={(value) => { setCode(value); setCodeError(undefined); }} error={codeError} />
        </div>
        {notice && <Banner status={notice.tone}>{notice.text}</Banner>}
      </form>
    </Dialog>
  );
}
