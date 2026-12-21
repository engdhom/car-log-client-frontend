import type { HttpClient, HttpRequest } from './HttpClient';
import { ApiProblemError, networkProblem, unexpectedProblem, type ApiProblem } from './apiProblem';

const RESERVED_PROBLEM_FIELDS = new Set(['type', 'title', 'status', 'detail', 'instance', 'code', 'errors', 'traceId']);

async function readProblem(response: Response): Promise<ApiProblem> {
  try {
    const body = (await response.json()) as Record<string, unknown>;
    if (typeof body.code !== 'string') return unexpectedProblem(response.status);
    const extras = Object.fromEntries(Object.entries(body).filter(([name]) => !RESERVED_PROBLEM_FIELDS.has(name)));
    const fieldErrors = (body.errors ?? {}) as Record<string, string[]>;
    return { status: response.status, code: body.code, fieldErrors, extras };
  } catch {
    // An error without a ProblemDetails body (e.g. a bare 401 from the JWT handler).
    return response.status === 401
      ? { status: 401, code: 'SessionExpired', fieldErrors: {}, extras: {} }
      : unexpectedProblem(response.status);
  }
}

export const createFetchHttpClient = (baseUrl: string): HttpClient => ({
  async send<T>({ method, path, body, accessToken }: HttpRequest): Promise<T> {
    // The website marker: the server then keeps the refresh token in an HttpOnly cookie (A4).
    const headers: Record<string, string> = { Accept: 'application/json', 'X-Client-Type': 'web' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiProblemError(networkProblem());
    }

    if (!response.ok) throw new ApiProblemError(await readProblem(response));
    if (response.status === 202 || response.status === 204) return undefined as T;
    return (await response.json()) as T;
  },
});
