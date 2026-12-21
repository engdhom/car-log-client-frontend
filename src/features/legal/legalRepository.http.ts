import type { HttpClient } from '../../shared/http/HttpClient';
import type { LegalRepository } from './legalRepository';
import type { LegalDocument } from './legal.types';

export const createHttpLegalRepository = (http: HttpClient): LegalRepository => ({
  getCurrent: (kind) => http.send<LegalDocument>({ method: 'GET', path: `/api/legal-documents/${kind}` }),
});
