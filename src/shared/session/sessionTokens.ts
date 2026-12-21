export interface SessionTokens {
  accessToken: string;
  /** ISO time. */
  accessTokenExpiresAt: string;
  refreshToken: string;
  /** ISO time. */
  refreshTokenExpiresAt: string;
}

/**
 * The ONLY place that decides where the session tokens live in the browser.
 * Decision A4 (refresh token transport) is under security review: if it changes
 * (for example to an HttpOnly cookie), replace the implementation below and nothing else.
 */
export interface SessionTokenStore {
  read(): SessionTokens | null;
  save(tokens: SessionTokens): void;
  clear(): void;
}

const STORAGE_KEY = 'carlog.session';

export const createLocalStorageTokenStore = (): SessionTokenStore => ({
  read() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) return null;
      const tokens = JSON.parse(stored) as SessionTokens;
      // An expired refresh token means the session is over.
      if (Date.parse(tokens.refreshTokenExpiresAt) <= Date.now()) {
        window.localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return tokens;
    } catch {
      return null;
    }
  },
  save(tokens) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  },
  clear() {
    window.localStorage.removeItem(STORAGE_KEY);
  },
});
