export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
}

/**
 * Splits the document text into sections. A line starting with "## " opens a section;
 * text before the first heading (or a text with no headings) becomes one untitled section.
 */
export function toSections(content: string): LegalSection[] {
  const sections: LegalSection[] = [];
  let current: LegalSection = { id: 'section-0', title: '', paragraphs: [] };
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('## ')) {
      if (current.title || current.paragraphs.length) sections.push(current);
      current = { id: `section-${sections.length + 1}`, title: trimmed.slice(3).trim(), paragraphs: [] };
    } else if (trimmed) {
      current.paragraphs.push(trimmed);
    }
  }
  if (current.title || current.paragraphs.length) sections.push(current);
  return sections;
}

/** «21 ديسمبر 2026» with Western digits (design system §3). */
export const formatLegalDate = (isoDate: string) =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(isoDate));
