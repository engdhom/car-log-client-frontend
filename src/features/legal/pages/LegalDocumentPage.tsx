import { useEffect, useState, type ReactNode } from 'react';
import { Banner, Spinner } from '@carlog/ui-package';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectLegalDocument, selectLegalDocumentFailed } from '../legalSelectors';
import { loadLegalDocument } from '../legalSlice';
import { formatDate } from '../../../shared/utils/dates';
import { toSections } from '../legalContent';
import type { LegalDocumentKind } from '../legal.types';
import styles from './LegalDocumentPage.module.css';

const TITLES: Record<LegalDocumentKind, string> = {
  terms: 'الشروط والأحكام',
  privacy: 'سياسة الخصوصية',
};

/** Public Terms and Privacy pages (D-23) · ACCOUNT_SCREENS §2.8. The top bar comes from the route layout. */
export function LegalDocumentPage({ kind, topBar }: { kind: LegalDocumentKind; topBar: ReactNode }) {
  const dispatch = useAppDispatch();
  const document = useAppSelector(selectLegalDocument(kind));
  const hasFailed = useAppSelector(selectLegalDocumentFailed(kind));
  const [activeSectionId, setActiveSectionId] = useState<string>();
  const sections = document ? toSections(document.content) : [];
  const titledSections = sections.filter((section) => section.title);

  useEffect(() => {
    if (!document) void dispatch(loadLegalDocument(kind));
  }, [dispatch, document, kind]);

  useEffect(() => {
    const previousTitle = window.document.title;
    window.document.title = `${TITLES[kind]} | CarLog`;
    return () => { window.document.title = previousTitle; };
  }, [kind]);

  // Highlight the section being read in the contents box.
  useEffect(() => {
    if (!titledSections.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.find((entry) => entry.isIntersecting);
      if (visible) setActiveSectionId(visible.target.id);
    }, { rootMargin: '-80px 0px -60% 0px' });
    titledSections.forEach((section) => {
      const element = window.document.getElementById(section.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [document]); // eslint-disable-line react-hooks/exhaustive-deps

  let body: ReactNode;
  if (hasFailed) body = <Banner status="danger">حدث خطأ، حاول مرة أخرى</Banner>;
  else if (!document) body = <div className={styles.loading}><Spinner size="xl" label="جارٍ التحميل" /></div>;
  else {
    body = (
      <div className={styles.layout}>
        <article className={styles.article}>
          <Banner status="warning" title="نسخة أولية غير رسمية">
            هذا نص مؤقت للعرض فقط وليس الوثيقة الرسمية. سننشر النص المعتمد قبل إطلاق الخدمة.
          </Banner>
          <h1 className={styles.title}>{TITLES[kind]}</h1>
          <p className={styles.meta}>
            الإصدار <bdi>{document.version}</bdi> · آخر تحديث: {formatDate(document.publishedAt)}
          </p>
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className={styles.section}>
              {section.title && <h2 className={styles.sectionTitle}>{index + (sections[0].title ? 1 : 0)}. {section.title}</h2>}
              {section.paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
            </section>
          ))}
        </article>
        {titledSections.length > 0 && (
          <nav className={styles.contents} aria-label="المحتويات">
            <details open>
              <summary className={styles.contentsTitle}>المحتويات</summary>
              <ol>
                {titledSections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className={section.id === activeSectionId ? styles.current : undefined}
                      aria-current={section.id === activeSectionId ? 'location' : undefined}>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          </nav>
        )}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {topBar}
      <main className={styles.main}>{body}</main>
    </div>
  );
}
