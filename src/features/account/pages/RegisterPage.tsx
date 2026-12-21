import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Banner, Button, Checkbox, PasswordField, TextField } from '@carlog/ui-package';
import { useAppDispatch } from '../../../app/hooks';
import type { ApiProblem } from '../../../shared/http/apiProblem';
import { register } from '../accountSlice';
import { PASSWORD_HINT, fieldMessage, generalNotice, keepsPasswords, ruleMessage } from '../accountMessages';
import {
  cleanEmail, cleanFullName, confirmPasswordRule, emailRule, fullNameRule, newPasswordRule,
} from '../accountValidation';
import styles from '../components/authForm.module.css';
import type { ConfirmEmailPageState, RegisterPageState } from './flowState';
import { useFieldErrors } from '../../../shared/forms/useFieldErrors';
import { useFocusFirstError } from '../../../shared/forms/useFocusFirstError';

interface RegisterValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  hasAcceptedLegalDocuments: boolean;
}

const checkRegister = (values: RegisterValues) => ({
  fullName: fullNameRule(values.fullName),
  email: emailRule(values.email),
  password: newPasswordRule(values.password, values.email),
  confirmPassword: confirmPasswordRule(values.password, values.confirmPassword),
  hasAcceptedLegalDocuments: values.hasAcceptedLegalDocuments ? null : 'LegalDocumentsNotAccepted',
});

/** FR-1: create account · ACCOUNT_SCREENS §2.1 */
export function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const returned = (useLocation().state ?? {}) as RegisterPageState;

  const [fullName, setFullName] = useState(returned.fullName ?? '');
  const [email, setEmail] = useState(returned.email ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasAccepted, setHasAccepted] = useState(false);
  const [problem, setProblem] = useState<ApiProblem | null>(null);
  const [isSending, setIsSending] = useState(false);
  const { containerRef, focusFirstError } = useFocusFirstError();
  const values: RegisterValues = { fullName, email, password, confirmPassword, hasAcceptedLegalDocuments: hasAccepted };
  const { ruleOf, changedSinceSubmit, submit, handleBlur } = useFieldErrors(values, checkRegister);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    if (submit()) {
      focusFirstError();
      return;
    }

    setIsSending(true);
    const action = await dispatch(register({
      fullName: cleanFullName(fullName),
      email: cleanEmail(email),
      password,
      confirmPassword,
      hasAcceptedLegalDocuments: true,
    }));
    setIsSending(false);

    if (register.fulfilled.match(action)) {
      const state: ConfirmEmailPageState = { ...action.payload, fullName: cleanFullName(fullName), arrivedFrom: 'register' };
      navigate('/confirm-email', { state });
      return;
    }
    const failure = action.payload ?? null;
    setProblem(failure);
    focusFirstError();
    if (failure?.code !== 'ValidationFailed' && failure?.code !== 'EmailAlreadyRegistered' && !keepsPasswords(failure)) {
      // Connection lost or unexpected error: keep the values except the two passwords.
      setPassword('');
      setConfirmPassword('');
    }
  }

  // A server error about a field goes once the field changes (DESIGN_SYSTEM §7.2).
  const errorFor = (field: keyof RegisterValues) =>
    ruleMessage(ruleOf(field)) ?? (changedSinceSubmit(field) ? undefined : fieldMessage(problem, field));
  const consentError = errorFor('hasAcceptedLegalDocuments');

  return (
    <form ref={containerRef} className={styles.form} onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
      <h1 className={styles.title}>أنشئ حسابك</h1>
      <p className={styles.lead}>سجّل صيانة مركبتك وتكاليفها في مكان واحد.</p>

      <TextField label="الاسم الكامل" value={fullName} onChange={(event) => setFullName(event.target.value)}
        autoComplete="name" error={errorFor('fullName')} />
      <TextField label="البريد الإلكتروني" type="email" dir="ltr" placeholder="name@example.com" value={email}
        onChange={(event) => setEmail(event.target.value)} autoComplete="email" error={errorFor('email')} />
      <PasswordField label="كلمة المرور" value={password} onChange={(event) => setPassword(event.target.value)}
        autoComplete="new-password" help={PASSWORD_HINT} error={errorFor('password')} />
      <PasswordField label="تأكيد كلمة المرور" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)}
        autoComplete="new-password" error={errorFor('confirmPassword')} />

      <Checkbox
          checked={hasAccepted}
          onChange={(event) => setHasAccepted(event.target.checked)}
          error={consentError}
          label={
            <>
              أوافق على{' '}
              <a className="link" href="/terms" target="_blank" rel="noopener">الشروط والأحكام</a>
              {' '}و<a className="link" href="/privacy" target="_blank" rel="noopener">سياسة الخصوصية</a>
            </>
          }
        />

      {problem?.code === 'EmailAlreadyRegistered' && !changedSinceSubmit('email') && (
        <Banner status="warning">
          هذا البريد مسجّل مسبقًا. <Link to="/login" state={{ email: cleanEmail(email) }}>سجّل الدخول</Link>
        </Banner>
      )}
      {problem && !['ValidationFailed', 'EmailAlreadyRegistered'].includes(problem.code) && (
        <Banner status={generalNotice(problem).tone}>{generalNotice(problem).text}</Banner>
      )}

      <Button type="submit" size="lg" fullWidth loading={isSending}>
        {isSending ? 'جارٍ إنشاء الحساب' : 'إنشاء الحساب'}
      </Button>
      <p className={styles.footLink}>لديك حساب؟ <Link className="link" to="/login">سجّل الدخول</Link></p>
    </form>
  );
}
