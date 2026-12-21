import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiProblemError, networkProblem } from '../http/apiProblem';
import type { HttpClient, HttpRequest } from '../http/HttpClient';
import { createSessionHttpClient } from './sessionHttpClient';
import { createMemoryTokenStore, type SessionTokens } from './sessionTokens';

const NOW = Date.parse('2026-12-21T10:00:00Z');
const inMinutes = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString();
const problem = (status: number, code: string) => new ApiProblemError({ status, code, fieldErrors: {}, extras: {} });

function setup(initial: SessionTokens | null = { accessToken: 'old', accessTokenExpiresAt: inMinutes(30) }) {
  const tokenStore = createMemoryTokenStore();
  if (initial) tokenStore.save(initial);
  const sent: HttpRequest[] = [];
  const http = { send: vi.fn(async (request: HttpRequest) => { sent.push(request); return { ok: true }; }) };
  const refresh = vi.fn(async (): Promise<SessionTokens> => ({ accessToken: 'new', accessTokenExpiresAt: inMinutes(60) }));
  const onSessionEnded = vi.fn();
  const client = createSessionHttpClient({ http: http as unknown as HttpClient, tokenStore, refresh, onSessionEnded });
  return { client, http, sent, refresh, onSessionEnded, tokenStore };
}

const GET_PROFILE: HttpRequest = { method: 'GET', path: '/api/accounts/profile' };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createSessionHttpClient', () => {
  it('sends the access token while it is valid, without refreshing', async () => {
    const { client, sent, refresh } = setup();

    await client.send(GET_PROFILE);

    expect(sent[0]).toEqual({ ...GET_PROFILE, accessToken: 'old' });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes first when the token expires within 30 seconds', async () => {
    const { client, sent, refresh, tokenStore } = setup({ accessToken: 'old', accessTokenExpiresAt: new Date(NOW + 29_000).toISOString() });

    await client.send(GET_PROFILE);

    expect(refresh).toHaveBeenCalledOnce();
    expect(sent[0].accessToken).toBe('new');
    expect(tokenStore.read()?.accessToken).toBe('new');
  });

  it('refreshes after the token has expired', async () => {
    const { client, sent, refresh } = setup({ accessToken: 'old', accessTokenExpiresAt: inMinutes(-1) });

    await client.send(GET_PROFILE);

    expect(refresh).toHaveBeenCalledOnce();
    expect(sent[0].accessToken).toBe('new');
  });

  it('shares one refresh between parallel requests (rotation revokes the old refresh token)', async () => {
    const { client, sent, refresh } = setup({ accessToken: 'old', accessTokenExpiresAt: inMinutes(-1) });

    await Promise.all([client.send(GET_PROFILE), client.send(GET_PROFILE), client.send({ method: 'PUT', path: '/api/accounts/profile', body: {} })]);

    expect(refresh).toHaveBeenCalledOnce();
    expect(sent.map((request) => request.accessToken)).toEqual(['new', 'new', 'new']);
  });

  it('refreshes again for a later expiry, not only once per client', async () => {
    const { client, refresh } = setup({ accessToken: 'old', accessTokenExpiresAt: inMinutes(-1) });
    await client.send(GET_PROFILE);
    vi.setSystemTime(NOW + 61 * 60_000);

    await client.send(GET_PROFILE);

    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('renews once and retries when the server answers 401', async () => {
    const { client, http, sent, refresh } = setup();
    http.send.mockRejectedValueOnce(problem(401, 'Unauthorized'));

    await expect(client.send(GET_PROFILE)).resolves.toEqual({ ok: true });

    expect(refresh).toHaveBeenCalledOnce();
    expect(http.send).toHaveBeenCalledTimes(2);
    expect(sent.at(-1)?.accessToken).toBe('new');
  });

  it('does not retry other errors', async () => {
    const { client, http, refresh } = setup();
    http.send.mockRejectedValueOnce(problem(400, 'ValidationFailed'));

    await expect(client.send(GET_PROFILE)).rejects.toMatchObject({ problem: { code: 'ValidationFailed' } });

    expect(refresh).not.toHaveBeenCalled();
    expect(http.send).toHaveBeenCalledOnce();
  });

  it('ends the session when the refresh is refused', async () => {
    const { client, refresh, onSessionEnded, tokenStore, http } = setup({ accessToken: 'old', accessTokenExpiresAt: inMinutes(-1) });
    refresh.mockRejectedValueOnce(problem(401, 'InvalidRefreshToken'));

    await expect(client.send(GET_PROFILE)).rejects.toMatchObject({ problem: { status: 401, code: 'SessionExpired' } });

    expect(onSessionEnded).toHaveBeenCalledOnce();
    expect(tokenStore.read()).toBeNull();
    expect(http.send).not.toHaveBeenCalled();
  });

  it('ends the session when the refresh after a 401 is refused', async () => {
    const { client, http, refresh, onSessionEnded, tokenStore } = setup();
    http.send.mockRejectedValueOnce(problem(401, 'Unauthorized'));
    refresh.mockRejectedValueOnce(problem(401, 'InvalidRefreshToken'));

    await expect(client.send(GET_PROFILE)).rejects.toMatchObject({ problem: { code: 'SessionExpired' } });

    expect(onSessionEnded).toHaveBeenCalledOnce();
    expect(tokenStore.read()).toBeNull();
  });

  it('keeps the session when the refresh fails for lack of a connection', async () => {
    const { client, refresh, onSessionEnded, tokenStore } = setup({ accessToken: 'old', accessTokenExpiresAt: inMinutes(-1) });
    refresh.mockRejectedValueOnce(new ApiProblemError(networkProblem()));

    await expect(client.send(GET_PROFILE)).rejects.toMatchObject({ problem: { code: 'NetworkError' } });

    expect(onSessionEnded).not.toHaveBeenCalled();
    expect(tokenStore.read()?.accessToken).toBe('old');
  });

  it('ends the session at once when there is no session in memory', async () => {
    const { client, refresh, onSessionEnded, http } = setup(null);

    await expect(client.send(GET_PROFILE)).rejects.toMatchObject({ problem: { code: 'SessionExpired' } });

    expect(onSessionEnded).toHaveBeenCalledOnce();
    expect(refresh).not.toHaveBeenCalled();
    expect(http.send).not.toHaveBeenCalled();
  });

  it('allows a new refresh after a failed one', async () => {
    const { client, refresh } = setup({ accessToken: 'old', accessTokenExpiresAt: inMinutes(-1) });
    refresh.mockRejectedValueOnce(new ApiProblemError(networkProblem()));
    await expect(client.send(GET_PROFILE)).rejects.toBeInstanceOf(ApiProblemError);

    await expect(client.send(GET_PROFILE)).resolves.toEqual({ ok: true });

    expect(refresh).toHaveBeenCalledTimes(2);
  });
});
