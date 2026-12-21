import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { Banner, Button, Icon, OtpInput } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import { confirmEmail, resendEmailConfirmation } from '../accountSlice';
import {
  CODE_ATTEMPTS_EXCEEDED, CODE_EXPIRED, CODE_SEND_FAILED, CONFIRM_FIRST, generalNotice, type Notice,
  codeIncorrectMessage, confirmFirstHourlyLimit, fieldMessage, hourlyLimitMessage, minutesFromSeconds, ruleMessage,
} from '../accountMessages';
import { cleanCode, codeRule } from '../accountValidation';
import type { SignInPageState } from '../components/RouteGuards';
import styles from '../components/authForm.module.css';
import type { ConfirmEmailPageState, RegisterPageState } from './flowState';
import { useResend } from './useResend';
import { useFieldErrors } from '../../../shared/forms/useFieldErrors';
import { useFocusFirstError } from '../../../shared/forms/useFocusFirstError';

/** The banner under the lead explains why the user is here (ACCOUNT_SCREENS §2.2). */
function arrivalBanner(state: ConfirmEmailPageState) {
  const minutes = minutesFromSeconds(state.resendAvailableInSeconds);
  if (state.codeDeliveryStatus === 'SendFailed') return <Banner status="warning">{CODE_SEND_FAILED}</Banner>;
  if (state.arrivedFrom === 'signIn') {
    return <Banner status="info">{state.codeDeliveryStatus === 'HourlyLimitReached' ? confirmFirstHourlyLimit(minutes) : CONFIRM_FIRST}</Banner>;
  }
  if (state.codeDeliveryStatus === 'HourlyLimitReached') return <Banner status="warning">{hourlyLimitMessage(minutes)}</Banner>;
  return null;
}

const checkCode = (values: { code: string }) => ({ code: codeRule(values.code) });

/** FR-2: confirm email · ACCOUNT_SCREENS §2.2 */
export function ConfirmEmailPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const flow = useLocation().state as ConfirmEmailPageState | null;

  const [code, setCode] = useState('');
  // The server's answer about the code; it goes once the code changes (DESIGN_SYSTEM §7.2).
  const [serverCodeError, setServerCodeError] = useState<string>();
  const { ruleOf, submit, handleBlur } = useFieldErrors({ code }, checkCode);
  // Sending disables the code boxes, so focus falls to body; it goes back to the code after an error (BUG-WEB-03).
  const { containerRef, focusFirstError } = useFocusFirstError();
  const [submitError, setSubmitError] = useState<Notice>();
  const [isSending, setIsSending] = useState(false);
  const [showArrivalBanner, setShowArrivalBanner] = useState(true);

  const goToSignIn = (notice: SignInPageState['notice']) => {
    const state: SignInPageState = { email: flow?.email, notice };
    navigate('/login', { replace: true, state });
  };

  const { notice, resend, resendSeconds } = useResend(flow?.resendAvailableInSeconds ?? 0, async () => {
    setShowArrivalBanner(false);
    const action = await dispatch(resendEmailConfirmation(flow?.email ?? ''));
    return resendEmailConfirmation.fulfilled.match(action)
      ? { ok: true, delivery: action.payload }
      : { ok: false, problem: action.payload! };
  }, () => goToSignIn('emailAlreadyConfirmed'));

  // Refreshing loses the flow; the user comes back by signing in (FR-2).
  if (!flow?.email) return <Navigate to="/login" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError(undefined);
    setServerCodeError(undefined);
    if (submit()) {
      focusFirstError();
      return;
    }

    setIsSending(true);
    const action = await dispatch(confirmEmail({ email: flow!.email, code: cleanCode(code) }));
    setIsSending(false);
    if (confirmEmail.fulfilled.match(action)) {
      goToSignIn('emailConfirmed');
      return;
    }
    const problem = action.payload!;
    focusFirstError();
    switch (problem.code) {
      case 'CodeIncorrect': setServerCodeError(codeIncorrectMessage(problem)); break;
      case 'ValidationFailed': setServerCodeError(fieldMessage(problem, 'code') ?? ruleMessage('CodeFormat')); break;
      case 'CodeAttemptsExceeded': setSubmitError({ tone: 'danger', text: CODE_ATTEMPTS_EXCEEDED }); break;
      case 'CodeExpired': setSubmitError({ tone: 'danger', text: CODE_EXPIRED }); break;
      case 'EmailAlreadyConfirmed': goToSignIn('emailAlreadyConfirmed'); break;
      default: setSubmitError(generalNotice(problem));
    }
  }

  const changeEmailState: RegisterPageState = { fullName: flow.fullName, email: flow.email };

  return (
    <form ref={containerRef} className={styles.form} onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
      <span className={styles.iconBadge}><Icon icon={Mail} size="lg" /></span>
      <h1 className={styles.title}>أكّد بريدك الإلكتروني</h1>
      <p className={styles.lead}>
        أرسلنا رمزًا من 8 أرقام إلى <b className={styles.ltr}>{flow.email}</b>{' '}
        <Link className="link" to="/register" state={changeEmailState}>تغيير البريد</Link>
      </p>
      {showArrivalBanner && arrivalBanner(flow)}
      {notice && <Banner status={notice.tone}>{notice.text}</Banner>}

      <OtpInput
        label="رمز التحقق"
        value={code}
        onChange={(value) => { setCode(value); setServerCodeError(undefined); }}
        error={ruleMessage(ruleOf('code')) ?? serverCodeError}
        disabled={isSending}
        resendAvailableInSeconds={resendSeconds}
        onResend={resend}
        autoFocus
      />
      <p className={styles.hint}>صلاحية الرمز 10 دقائق</p>

      {submitError && <Banner status={submitError.tone}>{submitError.text}</Banner>}
      <Button type="submit" size="lg" fullWidth loading={isSending}>
        {isSending ? 'جارٍ التأكيد' : 'تأكيد'}
      </Button>
    </form>
  );
}
