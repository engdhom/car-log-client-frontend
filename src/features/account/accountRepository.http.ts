import type { HttpClient } from '../../shared/http/HttpClient';
import type { SessionTokens, SessionTokenStore } from '../../shared/session/sessionTokens';
import type { AccountRepository } from './accountRepository';
import type { CodeDelivery, Profile, RegisterResult } from './account.types';

export interface HttpAccountRepositoryDependencies {
  /** For anonymous routes. */
  http: HttpClient;
  /** For protected routes (bearer token + session renewal). */
  sessionHttp: HttpClient;
  tokenStore: SessionTokenStore;
}

export const refreshSession = (http: HttpClient, refreshToken: string) =>
  http.send<SessionTokens>({ method: 'POST', path: '/api/accounts/refresh', body: { refreshToken } });

export const createHttpAccountRepository = ({ http, sessionHttp, tokenStore }: HttpAccountRepositoryDependencies): AccountRepository => ({
  hasSession: () => tokenStore.read() !== null,

  register: (input) => http.send<RegisterResult>({ method: 'POST', path: '/api/accounts/register', body: input }),

  confirmEmail: (input) => http.send<void>({ method: 'POST', path: '/api/accounts/email-confirmation/confirm', body: input }),

  resendEmailConfirmation: (email) =>
    http.send<CodeDelivery>({ method: 'POST', path: '/api/accounts/email-confirmation/resend', body: { email } }),

  async signIn(input) {
    const tokens = await http.send<SessionTokens>({ method: 'POST', path: '/api/accounts/sign-in', body: input });
    tokenStore.save(tokens);
  },

  async signOut() {
    const tokens = tokenStore.read();
    tokenStore.clear();
    if (!tokens) return;
    try {
      // No bearer token: sign-out works even after the access token has expired.
      await http.send<void>({ method: 'POST', path: '/api/accounts/sign-out', body: { refreshToken: tokens.refreshToken } });
    } catch {
      // The session is already gone from the browser; an ended session or a lost connection needs no message (FR-4).
    }
  },

  getProfile: () => sessionHttp.send<Profile>({ method: 'GET', path: '/api/accounts/profile' }),

  updateProfile: (update) => sessionHttp.send<Profile>({ method: 'PUT', path: '/api/accounts/profile', body: update }),

  requestPasswordReset: (email) =>
    http.send<void>({ method: 'POST', path: '/api/accounts/password-reset/request', body: { email } }),

  resendPasswordReset: (email) =>
    http.send<CodeDelivery>({ method: 'POST', path: '/api/accounts/password-reset/resend', body: { email } }),

  confirmPasswordReset: (input) =>
    http.send<void>({ method: 'POST', path: '/api/accounts/password-reset/confirm', body: input }),
});
