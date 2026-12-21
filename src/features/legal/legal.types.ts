export type LegalDocumentKind = 'terms' | 'privacy';

export interface LegalDocument {
  kind: LegalDocumentKind;
  version: string;
  /** Plain text; lines starting with "## " start a numbered section. */
  content: string;
  /** ISO 8601 UTC. */
  publishedAt: string;
}
