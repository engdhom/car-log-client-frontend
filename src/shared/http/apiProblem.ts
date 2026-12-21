// Plain, serialisable description of a failed request, built from the server ProblemDetails.
export interface ApiProblem {
  status: number;
  /** Stable server code (see backend/docs/account-api-plan.md), or NetworkError / UnexpectedError. */
  code: string;
  /** ValidationFailed only: field name (camelCase) → rule codes. */
  fieldErrors: Record<string, string[]>;
  /** Extra numeric fields such as attemptsLeft, retryAfterSeconds, retryAfterMinutes. */
  extras: Record<string, unknown>;
}

export class ApiProblemError extends Error {
  readonly problem: ApiProblem;

  constructor(problem: ApiProblem) {
    super(problem.code);
    this.problem = problem;
  }
}

export const networkProblem = (): ApiProblem => ({ status: 0, code: 'NetworkError', fieldErrors: {}, extras: {} });

export const unexpectedProblem = (status = 500): ApiProblem => ({ status, code: 'UnexpectedError', fieldErrors: {}, extras: {} });

/** Turns anything a thunk caught into an ApiProblem. */
export function toApiProblem(error: unknown): ApiProblem {
  return error instanceof ApiProblemError ? error.problem : unexpectedProblem();
}

export const numberExtra = (problem: ApiProblem, name: string): number => {
  const value = problem.extras[name];
  return typeof value === 'number' ? value : 0;
};
