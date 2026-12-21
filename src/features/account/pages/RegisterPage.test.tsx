// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApiProblemError } from '../../../shared/http/apiProblem';
import { fakeServices, renderPage } from '../../../test/renderPage';
import { RegisterPage } from './RegisterPage';

function setup(state?: unknown) {
  const services = fakeServices();
  const view = renderPage(<RegisterPage />, { path: '/register', state, services });
  const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
  return {
    ...view,
    services,
    user: userEvent.setup(),
    fullName: field('الاسم الكامل'),
    email: field('البريد الإلكتروني'),
    password: field('كلمة المرور'),
    confirmPassword: field('تأكيد كلمة المرور'),
    consent: screen.getByRole('checkbox') as HTMLInputElement,
    submit: screen.getByRole('button', { name: 'إنشاء الحساب' }),
  };
}

async function fillValidForm(page: ReturnType<typeof setup>) {
  await page.user.type(page.fullName, '  عـــلي   أحمد ');
  await page.user.type(page.email, 'Ali.١@CarLog.test');
  await page.user.type(page.password, 'Qa-Pass-2026');
  await page.user.type(page.confirmPassword, 'Qa-Pass-2026');
  await page.user.click(page.consent);
}

describe('RegisterPage (FR-1)', () => {
  it('marks every wrong field on an empty submit, focuses the first one (BUG-WEB-02) and sends nothing', async () => {
    const page = setup();
    await page.user.click(page.submit);

    for (const input of [page.fullName, page.email, page.password]) {
      expect(input.getAttribute('aria-invalid')).toBe('true');
    }
    // Two empty passwords match, so the confirmation has no error of its own yet.
    expect(page.confirmPassword.getAttribute('aria-invalid')).not.toBe('true');
    expect(document.activeElement).toBe(page.fullName);
    expect(page.services.account.register).not.toHaveBeenCalled();
  });

  it('focuses the first wrong field even when earlier fields are valid', async () => {
    const page = setup();
    await page.user.type(page.fullName, 'علي');
    await page.user.click(page.submit);

    expect(document.activeElement).toBe(page.email);
  });

  it('refuses the request without accepting the legal documents', async () => {
    const page = setup();
    await fillValidForm(page);
    await page.user.click(page.consent);
    await page.user.click(page.submit);

    expect(page.services.account.register).not.toHaveBeenCalled();
  });

  it('sends the cleaned name and email and the passwords as typed', async () => {
    const page = setup();
    page.services.account.register.mockResolvedValue({ email: 'ali.1@carlog.test', codeDeliveryStatus: 'Sent', resendAvailableInSeconds: 120 });
    await fillValidForm(page);
    await page.user.click(page.submit);

    expect(page.services.account.register).toHaveBeenCalledWith({
      fullName: 'علي أحمد', email: 'ali.1@carlog.test', password: 'Qa-Pass-2026', confirmPassword: 'Qa-Pass-2026', hasAcceptedLegalDocuments: true,
    });
  });

  it('goes to the confirmation page with the email and delivery state, and no password (D-33)', async () => {
    const page = setup();
    page.services.account.register.mockResolvedValue({ email: 'ali.1@carlog.test', codeDeliveryStatus: 'Sent', resendAvailableInSeconds: 120 });
    await fillValidForm(page);
    await page.user.click(page.submit);

    const route = (await screen.findByTestId('other-route')).textContent ?? '';
    expect(route).toContain('route:/confirm-email');
    expect(route).toContain('"email":"ali.1@carlog.test"');
    expect(route).toContain('"arrivedFrom":"register"');
    expect(route).not.toContain('Qa-Pass-2026');
  });

  it('offers sign-in for an email already registered and keeps the passwords', async () => {
    const page = setup();
    page.services.account.register.mockRejectedValue(new ApiProblemError({ status: 409, code: 'EmailAlreadyRegistered', fieldErrors: {}, extras: {} }));
    await fillValidForm(page);
    await page.user.click(page.submit);

    expect(await screen.findByText(/هذا البريد مسجّل مسبقًا/)).toBeTruthy();
    expect(page.password.value).toBe('Qa-Pass-2026');
  });

  it('clears both passwords after a lost connection and keeps the other values', async () => {
    const page = setup();
    page.services.account.register.mockRejectedValue(new ApiProblemError({ status: 0, code: 'NetworkError', fieldErrors: {}, extras: {} }));
    await fillValidForm(page);
    await page.user.click(page.submit);

    await screen.findByRole('button', { name: 'إنشاء الحساب' });
    expect(page.password.value).toBe('');
    expect(page.confirmPassword.value).toBe('');
    expect(page.email.value).toBe('Ali.1@CarLog.test'); // digits are converted while typing
  });

  it('fills name and email when coming back through «تغيير البريد»', () => {
    const page = setup({ fullName: 'علي أحمد', email: 'ali@carlog.test' });

    expect(page.fullName.value).toBe('علي أحمد');
    expect(page.email.value).toBe('ali@carlog.test');
  });
});
