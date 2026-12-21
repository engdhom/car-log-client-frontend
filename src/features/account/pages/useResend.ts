import { useState } from 'react';
import { numberExtra, type ApiProblem } from '../../../shared/http/apiProblem';
import type { CodeDelivery } from '../account.types';
import {
  CODE_SEND_FAILED, GENERAL_ERROR, hourlyLimitMessage, resendCooldownMessage,
} from '../accountMessages';

export interface ResendNotice {
  tone: 'warning' | 'danger';
  text: string;
}

type ResendOutcome = { ok: true; delivery: CodeDelivery } | { ok: false; problem: ApiProblem };

/** Shared handling of "Resend" for email confirmation and password reset (FR-2, FR-7). */
export function useResend(initialSeconds: number, send: () => Promise<ResendOutcome>, onAlreadyConfirmed?: () => void) {
  const [notice, setNotice] = useState<ResendNotice | null>(null);
  // Seconds until "Resend" is available, always as the server last said (the OtpInput countdown follows it).
  const [resendSeconds, setResendSeconds] = useState(initialSeconds);

  async function resend(): Promise<void> {
    setResendSeconds(await waitingSeconds());
  }

  async function waitingSeconds(): Promise<number> {
    setNotice(null);
    const outcome = await send();
    if (outcome.ok) {
      if (outcome.delivery.codeDeliveryStatus === 'SendFailed') setNotice({ tone: 'warning', text: CODE_SEND_FAILED });
      return outcome.delivery.resendAvailableInSeconds;
    }
    const { problem } = outcome;
    switch (problem.code) {
      case 'ResendCooldown': {
        const seconds = numberExtra(problem, 'retryAfterSeconds');
        setNotice({ tone: 'warning', text: resendCooldownMessage(seconds) });
        return seconds;
      }
      case 'HourlyCodeLimit': {
        const minutes = numberExtra(problem, 'retryAfterMinutes');
        setNotice({ tone: 'warning', text: hourlyLimitMessage(minutes) });
        return minutes * 60;
      }
      case 'EmailAlreadyConfirmed':
        onAlreadyConfirmed?.();
        return 0;
      default:
        setNotice({ tone: 'danger', text: GENERAL_ERROR });
        return 0;
    }
  }

  return { notice, resend, resendSeconds };
}
