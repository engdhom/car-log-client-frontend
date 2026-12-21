import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { Banner, Button, Icon, TextField } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import { requestPasswordReset } from '../accountSlice';
import { GENERAL_ERROR, fieldMessage, ruleMessage } from '../accountMessages';
import { cleanEmail, emailRule } from '../accountValidation';
import type { SignInPageState } from '../components/RouteGuards';
import styles from '../components/authForm.module.css';
import type { ResetPasswordPageState } from './flowState';

/** FR-7 step 1: request a code · ACCOUNT_SCREENS §2.4 */
export function ResetPasswordPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const arrival = (useLocation().state ?? {}) as ResetPasswordPageState;

  const [email, setEmail] = useState(arrival.email ?? '');
  const [emailError, setEmailError] = useState<string>();
  const [hasFailed, setHasFailed] = useState(false);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const rule = emailRule(email);
    setEmailError(ruleMessage(rule));
    setHasFailed(false);
    if (rule) return;

    setIsSending(true);
    const action = await dispatch(requestPasswordReset(cleanEmail(email)));
    setIsSending(false);
    if (requestPasswordReset.fulfilled.match(action)) {
      // The same answer whether or not the email is registered (D-18).
      const state: ResetPasswordPageState = { email: cleanEmail(email) };
      navigate('/reset-password/code', { state });
      return;
    }
    const message = fieldMessage(action.payload ?? null, 'email');
    if (message) setEmailError(message);
    else setHasFailed(true);
  }

  const signInState: SignInPageState = { email: cleanEmail(email) || undefined };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <span className={styles.iconBadge}><Icon icon={KeyRound} size="lg" /></span>
      <h1 className={styles.title}>نسيت كلمة المرور؟</h1>
      <p className={styles.lead}>أدخل بريدك، وسنرسل إليه رمزًا لتعيين كلمة مرور جديدة.</p>

      <TextField label="البريد الإلكتروني" type="email" dir="ltr" placeholder="name@example.com" value={email}
        onChange={(event) => setEmail(event.target.value)} autoComplete="email" error={emailError} />

      {hasFailed && <Banner status="danger">{GENERAL_ERROR}</Banner>}
      <Button type="submit" size="lg" fullWidth loading={isSending}>
        {isSending ? 'جارٍ الإرسال' : 'إرسال الرمز'}
      </Button>
      <p className={styles.footLink}><Link className="link" to="/login" state={signInState}>العودة لتسجيل الدخول</Link></p>
    </form>
  );
}
