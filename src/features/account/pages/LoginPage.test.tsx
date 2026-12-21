// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApiProblemError } from '../../../shared/http/apiProblem';
import { fakeServices, renderPage } from '../../../test/renderPage';
import { LoginPage } from './LoginPage';

const problem = (status: number, code: string, extras: Record<string, unknown> = {}) =>
  new ApiProblemError({ status, code, fieldErrors: {}, extras });

function setup(state?: unknown) {
  const services = fakeServices();
  const view = renderPage(<LoginPage />, { path: '/login', state, services });
  const email = screen.getByLabelText('البريد الإلكتروني') as HTMLInputElement;
  const password = screen.getByLabelText('كلمة المرور') as HTMLInputElement;
  const submit = screen.getByRole('button', { name: 'تسجيل الدخول' });
  return { ...view, services, email, password, submit, user: userEvent.setup() };
}

describe('LoginPage (FR-3)', () => {
  it('shows both field errors on an empty submit, focuses the email and sends nothing', async () => {
    const { user, submit, email, services } = setup();
    await user.click(submit);

    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(email);
    expect(services.account.signIn).not.toHaveBeenCalled();
  });

  it('sends the cleaned email and the password exactly as typed', async () => {
    const { user, email, password, submit, services } = setup();
    services.account.signIn.mockResolvedValue(undefined);
    await user.type(email, '  Ali.١٢@CarLog.Test ');
    await user.type(password, ' Qa-Pass-2026 ');
    await user.click(submit);

    expect(services.account.signIn).toHaveBeenCalledWith({ email: 'ali.12@carlog.test', password: ' Qa-Pass-2026 ' });
  });

  it('goes to the account home after signing in', async () => {
    const { user, email, password, submit, services } = setup();
    services.account.signIn.mockResolvedValue(undefined);
    await user.type(email, 'ali@carlog.test');
    await user.type(password, 'Qa-Pass-2026');
    await user.click(submit);

    expect((await screen.findByTestId('other-route')).textContent).toContain('route:/account');
  });

  it('returns to the page the user came from', async () => {
    const { user, email, password, submit, services } = setup({ from: '/account/profile' });
    services.account.signIn.mockResolvedValue(undefined);
    await user.type(email, 'ali@carlog.test');
    await user.type(password, 'Qa-Pass-2026');
    await user.click(submit);

    expect((await screen.findByTestId('other-route')).textContent).toContain('route:/account/profile ');
  });

  it('keeps the email and clears the password after wrong credentials, with a general message', async () => {
    const { user, email, password, submit, services } = setup();
    services.account.signIn.mockRejectedValue(problem(401, 'InvalidCredentials'));
    await user.type(email, 'ali@carlog.test');
    await user.type(password, 'wrong-pass-1');
    await user.click(submit);

    expect(await screen.findByText('البريد الإلكتروني أو كلمة المرور غير صحيحة')).toBeTruthy();
    expect(email.value).toBe('ali@carlog.test');
    expect(password.value).toBe('');
  });

  it('sends an unconfirmed account to the confirmation page with the delivery state (D-6)', async () => {
    const { user, email, password, submit, services } = setup();
    services.account.signIn.mockRejectedValue(problem(403, 'EmailNotConfirmed', { codeDeliveryStatus: 'Sent', resendAvailableInSeconds: 120 }));
    await user.type(email, 'Ali@carlog.test');
    await user.type(password, 'Qa-Pass-2026');
    await user.click(submit);

    const route = (await screen.findByTestId('other-route')).textContent ?? '';
    expect(route).toContain('route:/confirm-email');
    expect(route).toContain('"email":"ali@carlog.test"');
    expect(route).toContain('"resendAvailableInSeconds":120');
    expect(route).toContain('"arrivedFrom":"signIn"');
  });

  it('shows the arrival notice and fills the email after confirming (D-9)', () => {
    const { email } = setup({ email: 'ali@carlog.test', notice: 'emailConfirmed' });

    expect(email.value).toBe('ali@carlog.test');
    expect(screen.getByText('تم تأكيد بريدك. سجّل الدخول الآن')).toBeTruthy();
  });

  it('shows the session-ended notice', () => {
    setup({ notice: 'sessionEnded' });

    expect(screen.getByText('انتهت جلستك. سجّل الدخول مرة أخرى')).toBeTruthy();
  });

  it('clears a field error the moment the value becomes valid (DESIGN_SYSTEM 7.2)', async () => {
    const { user, email, submit } = setup();
    await user.click(submit);
    await user.type(email, 'ali@carlog.test');

    await waitFor(() => expect(email.getAttribute('aria-invalid')).not.toBe('true'));
  });
});
