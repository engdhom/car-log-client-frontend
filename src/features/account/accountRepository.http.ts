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

/** The refresh token is read from the HttpOnly cookie, so no body is sent (A4). */
export const refreshSession = (http: HttpClient) =>
  http.send<SessionTokens>({ method: 'POST', path: '/api/accounts/refresh' });

export const createHttpAccountRepository = ({ http, sessionHttp, tokenStore }: HttpAccountRepositoryDependencies): AccountRepository => ({
  async restoreSession() {
    try {
      tokenStore.save(await refreshSession(http));
      return true;
    } catch {
      // No cookie (400), an ended session (401) or no connection: start signed out.
      return false;
    }
  },

  register: (input) => http.send<RegisterResult>({ method: 'POST', path: '/api/accounts/register', body: input }),

  confirmEmail: (input) => http.send<void>({ method: 'POST', path: '/api/accounts/email-confirmation/confirm', body: input }),

  resendEmailConfirmation: (email) =>
    http.send<CodeDelivery>({ method: 'POST', path: '/api/accounts/email-confirmation/resend', body: { email } }),

  async signIn(input) {
    const tokens = await http.send<SessionTokens>({ method: 'POST', path: '/api/accounts/sign-in', body: input });
    tokenStore.save(tokens);
  },

  async signOut() {
    tokenStore.clear();
    try {
      // The server revokes the token in the cookie and deletes the cookie; no bearer token is needed.
      await http.send<void>({ method: 'POST', path: '/api/accounts/sign-out' });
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
