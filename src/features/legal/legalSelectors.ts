import type { RootState } from '../../app/store';
import type { LegalDocumentKind } from './legal.types';

export const selectLegalDocument = (kind: LegalDocumentKind) => (state: RootState) => state.legal.documents[kind];
export const selectLegalDocumentFailed = (kind: LegalDocumentKind) => (state: RootState) => Boolean(state.legal.failed[kind]);
