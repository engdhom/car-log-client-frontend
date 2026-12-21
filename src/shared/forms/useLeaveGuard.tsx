import { useEffect, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import { Button, Dialog } from '@carlog/ui-package';

interface Destination {
  to: string;
  state?: unknown;
}

/**
 * Asks before leaving a form with unsaved changes (FR-6, FR-8, FR-11): a dialog for links inside the site and the
 * browser's own question on reload or close. `isActive` is false when the session ended, so sign-in can open.
 */
export function useLeaveGuard(isDirty: boolean, isActive: boolean) {
  const navigate = useNavigate();
  // Set after a successful save: the form leaves without asking.
  const [destination, setDestination] = useState<Destination | null>(null);

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    isDirty && isActive && !destination && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isDirty]);

  // Navigates once the blocker sees the new state.
  useEffect(() => {
    if (destination) navigate(destination.to, { state: destination.state });
  }, [destination, navigate]);

  const leaveDialog = (
    <Dialog
      open={blocker.state === 'blocked'}
      title="لديك تغييرات غير محفوظة"
      onClose={() => blocker.reset?.()}
      actions={(
        <>
          <Button variant="danger" onClick={() => blocker.proceed?.()}>غادر دون حفظ</Button>
          <Button variant="secondary" onClick={() => blocker.reset?.()}>ابقَ هنا</Button>
        </>
      )}
    >
      هل تريد المغادرة؟ ستضيع التغييرات التي لم تحفظها.
    </Dialog>
  );

  return { leaveDialog, leaveWithoutAsking: (to: string, state?: unknown) => setDestination({ to, state }) };
}
