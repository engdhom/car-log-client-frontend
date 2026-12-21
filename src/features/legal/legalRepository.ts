import type { LegalDocument, LegalDocumentKind } from './legal.types';

export interface LegalRepository {
  getCurrent(kind: LegalDocumentKind): Promise<LegalDocument>;
}
