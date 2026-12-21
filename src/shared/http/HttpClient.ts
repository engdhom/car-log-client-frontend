export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface HttpRequest {
  method: HttpMethod;
  path: string;
  body?: unknown;
  accessToken?: string;
}

export interface HttpClient {
  /** Resolves with the JSON body (undefined for 202/204). Rejects with ApiProblemError. */
  send<T>(request: HttpRequest): Promise<T>;
}
