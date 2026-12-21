import { useRef, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Banner, Button, Dialog } from '@carlog/ui-package';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { generalNotice, type Notice } from '../../../shared/http/problemNotice';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  confirmVariant?: 'primary' | 'danger';
  confirmIcon?: LucideIcon;
  cancelLabel?: string;
  /** Which button takes focus: the safe one (VEHICLE_SCREENS §1). «إلغاء البيع» loses nothing, so it focuses the confirm. */
  focus: 'confirm' | 'cancel';
  /** Runs the action: null on success, otherwise the server's problem, shown inside the dialog. */
  run: () => Promise<ApiProblem | null>;
  onClose: () => void;
}

/** A yes/no dialog for one vehicle action (delete, mark sold, new code, cancel sale). */
export function ConfirmDialog({
  open, title, children, confirmLabel, busyLabel, confirmVariant = 'primary', confirmIcon, cancelLabel = 'إلغاء', focus, run, onClose,
}: ConfirmDialogProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [failure, setFailure] = useState<Notice | null>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  async function confirm() {
    setIsRunning(true);
    setFailure(null);
    const problem = await run();
    setIsRunning(false);
    // An ended session goes to sign-in by itself.
    if (problem && problem.code !== 'SessionExpired') setFailure(generalNotice(problem));
  }

  const close = () => {
    if (isRunning) return;
    setFailure(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      title={title}
      onClose={close}
      initialFocus={focus === 'confirm' ? confirmButton : cancelButton}
      actions={(
        <>
          <Button ref={confirmButton} variant={confirmVariant} icon={confirmIcon} loading={isRunning} onClick={() => void confirm()}>
            {isRunning ? busyLabel : confirmLabel}
          </Button>
          <Button ref={cancelButton} variant="secondary" disabled={isRunning} onClick={close}>{cancelLabel}</Button>
        </>
      )}
    >
      {children}
      {failure && <Banner status={failure.tone}>{failure.text}</Banner>}
    </Dialog>
  );
}
