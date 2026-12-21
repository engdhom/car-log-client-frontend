// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ApiProblemError } from '../../../shared/http/apiProblem';
import { fakeServices, renderPage } from '../../../test/renderPage';
import { ConfirmEmailPage } from './ConfirmEmailPage';
import type { ConfirmEmailPageState } from './flowState';

const FLOW: ConfirmEmailPageState = { email: 'ali@carlog.test', codeDeliveryStatus: 'Sent', resendAvailableInSeconds: 120, arrivedFrom: 'register' };
const problem = (status: number, code: string, extras: Record<string, unknown> = {}) =>
  new ApiProblemError({ status, code, fieldErrors: {}, extras });

function setup(state: unknown = FLOW) {
  const services = fakeServices();
  const view = renderPage(<ConfirmEmailPage />, { path: '/confirm-email', state, services });
  const boxes = () => screen.queryAllByLabelText(/رمز التحقق: الخانة/) as HTMLInputElement[];
  return { ...view, services, boxes, user: userEvent.setup() };
}

async function typeCode(page: ReturnType<typeof setup>, code: string) {
  await page.user.click(page.boxes()[0]);
  await page.user.keyboard(code);
  await page.user.keyboard('{Enter}');
}

describe('ConfirmEmailPage (FR-2)', () => {
  it('sends the user to sign-in when the flow is lost (page refresh)', async () => {
    setup(null);

    expect((await screen.findByTestId('other-route')).textContent).toContain('route:/login');
  });

  it('shows the email and 8 code boxes', () => {
    const page = setup();

    expect(screen.getByText('ali@carlog.test')).toBeTruthy();
    expect(page.boxes()).toHaveLength(8);
  });

  it('sends the code with Arabic-Indic digits converted', async () => {
    const page = setup();
    page.services.account.confirmEmail.mockResolvedValue(undefined);
    await typeCode(page, '٦٧٣٩٩٧٤٦');

    expect(page.services.account.confirmEmail).toHaveBeenCalledWith({ email: 'ali@carlog.test', code: '67399746' });
  });

  it('goes to sign-in with the email and the confirmed notice, without signing in (D-9)', async () => {
    const page = setup();
    page.services.account.confirmEmail.mockResolvedValue(undefined);
    await typeCode(page, '67399746');

    const route = (await screen.findByTestId('other-route')).textContent ?? '';
    expect(route).toContain('route:/login');
    expect(route).toContain('"email":"ali@carlog.test"');
    expect(route).toContain('"notice":"emailConfirmed"');
    expect(page.services.account.signIn).not.toHaveBeenCalled();
  });

  it('shows the attempts left after a wrong code and puts focus back on the first box (BUG-WEB-03)', async () => {
    const page = setup();
    page.services.account.confirmEmail.mockRejectedValue(problem(400, 'CodeIncorrect', { attemptsLeft: 4 }));
    await typeCode(page, '11111111');

    expect(await screen.findByText(/المحاولات المتبقية: 4/)).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(page.boxes()[0]));
  });

  it('does not send an incomplete code', async () => {
    const page = setup();
    await typeCode(page, '1234');

    expect(page.services.account.confirmEmail).not.toHaveBeenCalled();
  });

  it('sends an already confirmed email to sign-in with its notice', async () => {
    const page = setup();
    page.services.account.confirmEmail.mockRejectedValue(problem(409, 'EmailAlreadyConfirmed'));
    await typeCode(page, '67399746');

    expect((await screen.findByTestId('other-route')).textContent).toContain('"notice":"emailAlreadyConfirmed"');
  });
});
