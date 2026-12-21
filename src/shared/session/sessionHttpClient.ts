import type { HttpClient, HttpRequest } from '../http/HttpClient';
import { ApiProblemError } from '../http/apiProblem';
import type { SessionTokens, SessionTokenStore } from './sessionTokens';

/** Refresh a little before the access token expires, so a request never races its expiry. */
const EXPIRY_MARGIN_MS = 30_000;

export interface SessionHttpClientOptions {
  http: HttpClient;
  tokenStore: SessionTokenStore;
  /** Exchanges a refresh token for a new pair (POST /api/accounts/refresh). */
  refresh: (refreshToken: string) => Promise<SessionTokens>;
  /** Called once when the session cannot be renewed; the tokens are already cleared. */
  onSessionEnded: () => void;
}

const sessionExpired = () =>
  new ApiProblemError({ status: 401, code: 'SessionExpired', fieldErrors: {}, extras: {} });

/**
 * HttpClient for protected routes: adds the bearer token, renews the session when the access
 * token has expired or the server answers 401, and ends the session when renewal fails.
 */
export function createSessionHttpClient({ http, tokenStore, refresh, onSessionEnded }: SessionHttpClientOptions): HttpClient {
  // One renewal at a time: parallel requests wait for the same refresh (rotation revokes the old token).
  let pendingRefresh: Promise<SessionTokens> | null = null;

  function endSession(): never {
    tokenStore.clear();
    onSessionEnded();
    throw sessionExpired();
  }

  async function renew(current: SessionTokens): Promise<SessionTokens> {
    pendingRefresh ??= refresh(current.refreshToken)
      .then((tokens) => {
        tokenStore.save(tokens);
        return tokens;
      })
      .finally(() => {
        pendingRefresh = null;
      });
    return pendingRefresh;
  }

  async function validTokens(): Promise<SessionTokens> {
    const tokens = tokenStore.read();
    if (!tokens) return endSession();
    if (Date.parse(tokens.accessTokenExpiresAt) - EXPIRY_MARGIN_MS > Date.now()) return tokens;
    try {
      return await renew(tokens);
    } catch (error) {
      if (error instanceof ApiProblemError && error.problem.status === 0) throw error;
      return endSession();
    }
  }

  return {
    async send<T>(request: HttpRequest): Promise<T> {
      const tokens = await validTokens();
      try {
        return await http.send<T>({ ...request, accessToken: tokens.accessToken });
      } catch (error) {
        if (!(error instanceof ApiProblemError) || error.problem.status !== 401) throw error;
        // The server refused the access token: renew once and retry.
        let renewed: SessionTokens;
        try {
          renewed = await renew(tokens);
        } catch (renewError) {
          if (renewError instanceof ApiProblemError && renewError.problem.status === 0) throw renewError;
          return endSession();
        }
        return http.send<T>({ ...request, accessToken: renewed.accessToken });
      }
    },
  };
}
