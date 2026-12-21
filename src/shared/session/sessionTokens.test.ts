import { describe, expect, it } from 'vitest';
import { createMemoryTokenStore } from './sessionTokens';

const TOKENS = { accessToken: 'access-1', accessTokenExpiresAt: '2026-12-21T11:00:00Z' };

describe('createMemoryTokenStore (A4)', () => {
  it('starts empty', () => {
    expect(createMemoryTokenStore().read()).toBeNull();
  });

  it('keeps only the access token and its expiry, never a refresh token', () => {
    const store = createMemoryTokenStore();
    store.save({ ...TOKENS, refreshToken: 'must-not-be-kept' } as typeof TOKENS);

    expect(store.read()).toEqual(TOKENS);
  });

  it('keeps a copy, so later changes to the saved object do not leak in', () => {
    const store = createMemoryTokenStore();
    const saved = { ...TOKENS };
    store.save(saved);
    saved.accessToken = 'changed';

    expect(store.read()?.accessToken).toBe('access-1');
  });

  it('clears the session', () => {
    const store = createMemoryTokenStore();
    store.save(TOKENS);
    store.clear();

    expect(store.read()).toBeNull();
  });

  it('keeps each store separate', () => {
    const first = createMemoryTokenStore();
    first.save(TOKENS);

    expect(createMemoryTokenStore().read()).toBeNull();
  });
});
