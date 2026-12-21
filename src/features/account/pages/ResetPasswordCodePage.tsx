import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Banner, Button, OtpInput, PasswordField } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { confirmPasswordReset, resendPasswordReset } from '../accountSlice';
import {
  CODE_ATTEMPTS_EXCEEDED, CODE_EXPIRED, PASSWORD_HINT, RESET_CODE_SENT, generalNotice,
  codeIncorrectMessage, fieldMessage, ruleMessage,
} from '../accountMessages';
import { cleanCode, codeRule, confirmPasswordRule, newPasswordRule } from '../accountValidation';
import { useFieldErrors } from '../../../shared/forms/useFieldErrors';
import { useFocusFirstError } from '../../../shared/forms/useFocusFirstError';
import type { SignInPageState } from '../components/RouteGuards';
import styles from '../components/authForm.module.css';
import type { ResetPasswordPageState } from './flowState';
import { useResend } from './useResend';

const RESEND_COOLDOWN_SECONDS = 120;

/** FR-7 step 2: code + new password · ACCOUNT_SCREENS §2.5 */
export function ResetPasswordCodePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const flow = useLocation().state as ResetPasswordPageState | null;
  const email = flow?.email ?? '';

  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const [isSending, setIsSending] = useState(false);

  const { notice, resend, resendSeconds } = useResend(RESEND_COOLDOWN_SECONDS, async () => {
    const action = await dispatch(resendPasswordReset(email));
    return resendPasswordReset.fulfilled.match(action)
      ? { ok: true, delivery: action.payload }
      : { ok: false, problem: action.payload! };
  });

  const { containerRef, focusFirstError } = useFocusFirstError();
  const { ruleOf, changedSinceSubmit, submit, handleBlur } = useFieldErrors(
    { code, newPassword, confirmNewPassword },
    (values) => ({
      code: codeRule(values.code),
      newPassword: newPasswordRule(values.newPassword, email),
      confirmNewPassword: confirmPasswordRule(values.newPassword, values.confirmNewPassword),
    }),
  );

  if (!email) return <Navigate to="/reset-password" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    if (submit()) {
      focusFirstError();
      return;
    }

    setIsSending(true);
    const action = await dispatch(confirmPasswordReset({ email, code: cleanCode(code), newPassword, confirmNewPassword }));
    setIsSending(false);
    if (confirmPasswordReset.fulfilled.match(action)) {
      const state: SignInPageState = { email, notice: 'passwordChanged' };
      navigate('/login', { replace: true, state });
      return;
    }
    const failure = action.payload!;
    setProblem(failure);
    focusFirstError();
    // Wrong code keeps the password fields; a lost connection clears them (FR-7).
    if (!['CodeIncorrect', 'CodeAttemptsExceeded', 'CodeExpired', 'ValidationFailed', 'TooManyRequests'].includes(failure.code)) {
      setNewPassword('');
      setConfirmNewPassword('');
    }
  }

  // A server error about a field goes once the field changes (DESIGN_SYSTEM §7.2).
  const serverError = (field: 'code' | 'newPassword' | 'confirmNewPassword') =>
    (changedSinceSubmit(field) ? undefined : fieldMessage(problem, field));
  const codeError = ruleMessage(ruleOf('code'))
    ?? (changedSinceSubmit('code') ? undefined : problem?.code === 'CodeIncorrect' ? codeIncorrectMessage(problem) : serverError('code'));
  const bannerError = problem && {
    CodeAttemptsExceeded: CODE_ATTEMPTS_EXCEEDED,
    CodeExpired: CODE_EXPIRED,
  }[problem.code];
  const showGeneralError = problem && !bannerError && !['CodeIncorrect', 'ValidationFailed'].includes(problem.code);
  const changeEmailState: ResetPasswordPageState = { email };

  return (
    <form ref={containerRef} className={styles.form} onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
      <h1 className={styles.title}>تعيين كلمة مرور جديدة</h1>
      <Banner status="info">{RESET_CODE_SENT}</Banner>
      <p className={styles.lead}>
        الرمز المرسل إلى <b className={styles.ltr}>{email}</b> ·{' '}
        <Link className="link" to="/reset-password" state={changeEmailState}>تغيير البريد</Link>
      </p>
      {notice && <Banner status={notice.tone}>{notice.text}</Banner>}

      <OtpInput
        label="رمز التحقق"
        value={code}
        onChange={setCode}
        error={codeError}
        disabled={isSending}
        resendAvailableInSeconds={resendSeconds}
        onResend={resend}
        autoFocus
      />
      <PasswordField label="كلمة المرور الجديدة" value={newPassword} onChange={(event) => setNewPassword(event.target.value)}
        autoComplete="new-password" help={PASSWORD_HINT}
        error={ruleMessage(ruleOf('newPassword')) ?? serverError('newPassword')} />
      <PasswordField label="تأكيد كلمة المرور الجديدة" value={confirmNewPassword}
        onChange={(event) => setConfirmNewPassword(event.target.value)} autoComplete="new-password"
        error={ruleMessage(ruleOf('confirmNewPassword')) ?? serverError('confirmNewPassword')} />

      {bannerError && <Banner status="danger">{bannerError}</Banner>}
      {showGeneralError && <Banner status={generalNotice(problem).tone}>{generalNotice(problem).text}</Banner>}
      <Button type="submit" size="lg" fullWidth loading={isSending}>
        {isSending ? 'جارٍ التعيين' : 'تعيين كلمة المرور'}
      </Button>
    </form>
  );
}
