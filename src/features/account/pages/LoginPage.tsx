import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Banner, Button, PasswordField, TextField, type BannerStatus } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import { numberExtra, type ApiProblem } from '../../../shared/http/apiProblem';
import type { CodeDeliveryStatus } from '../account.types';
import { signIn } from '../accountSlice';
import {
  EMAIL_ALREADY_CONFIRMED, EMAIL_CONFIRMED, INVALID_CREDENTIALS, PASSWORD_CHANGED, SESSION_ENDED,
  fieldMessage, ruleMessage, signInLockedMessage, generalNotice, keepsPasswords, type Notice,
} from '../accountMessages';
import { cleanEmail, emailRule, signInPasswordRule } from '../accountValidation';
import { useFieldErrors } from '../../../shared/forms/useFieldErrors';
import { useFocusFirstError } from '../../../shared/forms/useFocusFirstError';
import { ACCOUNT_HOME, type SignInPageState } from '../components/RouteGuards';
import styles from '../components/authForm.module.css';
import type { ConfirmEmailPageState, ResetPasswordPageState } from './flowState';

const NOTICES: Record<NonNullable<SignInPageState['notice']>, { tone: BannerStatus; text: string }> = {
  emailConfirmed: { tone: 'success', text: EMAIL_CONFIRMED },
  emailAlreadyConfirmed: { tone: 'info', text: EMAIL_ALREADY_CONFIRMED },
  passwordChanged: { tone: 'success', text: PASSWORD_CHANGED },
  sessionEnded: { tone: 'info', text: SESSION_ENDED },
};

function failureNotice(problem: ApiProblem): Notice {
  if (problem.code === 'InvalidCredentials') return { tone: 'danger', text: INVALID_CREDENTIALS };
  if (problem.code === 'SignInLocked') return { tone: 'danger', text: signInLockedMessage(numberExtra(problem, 'retryAfterMinutes')) };
  return generalNotice(problem);
}

const checkSignIn = (values: { email: string; password: string }) => ({
  email: emailRule(values.email),
  password: signInPasswordRule(values.password),
});

/** FR-3: sign in · ACCOUNT_SCREENS §2.3 */
export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const arrival = (useLocation().state ?? {}) as SignInPageState;

  const [email, setEmail] = useState(arrival.email ?? '');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const [isSending, setIsSending] = useState(false);
  const { containerRef, focusFirstError } = useFocusFirstError();
  const { ruleOf, changedSinceSubmit, submit, handleBlur } = useFieldErrors({ email, password }, checkSignIn);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    if (submit()) {
      focusFirstError();
      return;
    }

    setIsSending(true);
    const action = await dispatch(signIn({ email: cleanEmail(email), password }));
    setIsSending(false);

    if (signIn.fulfilled.match(action)) {
      navigate(arrival.from ?? ACCOUNT_HOME, { replace: true });
      return;
    }
    const failure = action.payload!;
    if (failure.code === 'EmailNotConfirmed') {
      // D-6: no sign-in before confirmation; a code was sent (or the hourly limit applies, D-34).
      const state: ConfirmEmailPageState = {
        email: cleanEmail(email),
        codeDeliveryStatus: (failure.extras.codeDeliveryStatus as CodeDeliveryStatus) ?? 'Sent',
        resendAvailableInSeconds: numberExtra(failure, 'resendAvailableInSeconds'),
        arrivedFrom: 'signIn',
      };
      navigate('/confirm-email', { state });
      return;
    }
    setProblem(failure);
    focusFirstError();
    // The email is kept after a failed attempt; the password is cleared, except after the general request limit.
    if (!keepsPasswords(failure)) setPassword('');
  }

  // A server error about a field goes once the field changes (DESIGN_SYSTEM §7.2).
  const errorFor = (field: 'email' | 'password') =>
    ruleMessage(ruleOf(field)) ?? (changedSinceSubmit(field) ? undefined : fieldMessage(problem, field));
  const notice = arrival.notice && !problem ? NOTICES[arrival.notice] : null;
  const failure = problem && problem.code !== 'ValidationFailed' ? failureNotice(problem) : null;
  const resetState: ResetPasswordPageState = { email: cleanEmail(email) || undefined };

  return (
    <form ref={containerRef} className={styles.form} onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
      <h1 className={styles.title}>تسجيل الدخول</h1>
      <p className={styles.lead}>أهلًا بعودتك.</p>
      {notice && <Banner status={notice.tone}>{notice.text}</Banner>}

      <TextField label="البريد الإلكتروني" type="email" dir="ltr" placeholder="name@example.com" value={email}
        onChange={(event) => setEmail(event.target.value)} autoComplete="email"
        error={errorFor('email')} />
      <PasswordField label="كلمة المرور" value={password} onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password" error={errorFor('password')} />
      <Link className={`link ${styles.startLink}`} to="/reset-password" state={resetState}>نسيت كلمة المرور؟</Link>

      {failure && <Banner status={failure.tone}>{failure.text}</Banner>}

      <Button type="submit" size="lg" fullWidth loading={isSending}>
        {isSending ? 'جارٍ تسجيل الدخول' : 'تسجيل الدخول'}
      </Button>
      <p className={styles.footLink}>ليس لديك حساب؟ <Link className="link" to="/register">أنشئ حسابًا</Link></p>
    </form>
  );
}
