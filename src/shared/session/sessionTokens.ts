/** The access token of the current session. The refresh token lives in an HttpOnly cookie the scripts cannot read (A4). */
export interface SessionTokens {
  accessToken: string;
  /** ISO time. */
  accessTokenExpiresAt: string;
}

/**
 * The ONLY place that keeps the session in the browser. Decision A4 (21 Dec 2026): the refresh token is an
 * HttpOnly cookie set by the server, and the access token stays in memory only, never in localStorage.
 * After a page reload the memory is empty, so the app renews the session through the cookie first.
 */
export interface SessionTokenStore {
  read(): SessionTokens | null;
  save(tokens: SessionTokens): void;
  clear(): void;
}

export function createMemoryTokenStore(): SessionTokenStore {
  let current: SessionTokens | null = null;
  return {
    read: () => current,
    save(tokens) {
      current = { accessToken: tokens.accessToken, accessTokenExpiresAt: tokens.accessTokenExpiresAt };
    },
    clear() {
      current = null;
    },
  };
}
