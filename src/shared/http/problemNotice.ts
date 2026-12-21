// Messages for failures that are not tied to a field, shared by every feature (ACCOUNT_SCREENS §1.3).
import type { ApiProblem } from './apiProblem';

export const GENERAL_ERROR = 'حدث خطأ، حاول مرة أخرى';
export const TOO_MANY_REQUESTS = 'طلبات كثيرة في وقت قصير. انتظر دقيقة ثم حاول مرة أخرى';

export interface Notice {
  tone: 'warning' | 'danger';
  text: string;
}

/**
 * The banner shown where the general error goes: the server's general request limit (TooManyRequests) is a
 * warning with its own text; anything else is the general error.
 */
export const generalNotice = (problem: ApiProblem | null | undefined): Notice =>
  (problem?.code === 'TooManyRequests' ? { tone: 'warning', text: TOO_MANY_REQUESTS } : { tone: 'danger', text: GENERAL_ERROR });
