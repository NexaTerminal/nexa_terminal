import { createContext, useContext } from 'react';

/**
 * Which surface a document page renders on (tasks/public-tools-plan.md, Phase 2).
 *   'terminal' (default) — inside the Terminal, as always.
 *   'public'   — /alatki/dokumenti/<slug>: same form and live preview, no Terminal
 *                chrome, sample company placeholders, a watermark, and the download
 *                continues in the Terminal after free signup. Nothing typed is sent
 *                to the server from the public surface.
 * Provided by PublicDocumentPreview; every page built on BaseDocumentPage picks it up
 * without changes of its own.
 */
export const DocumentSurfaceContext = createContext({ surface: 'terminal' });
export const useDocumentSurface = () => useContext(DocumentSurfaceContext);

/** Company placeholders for the public preview (visitors have no company data). */
export const SAMPLE_COMPANY = {
  companyName: '[Назив на Вашата фирма]',
  address: '[Адреса на фирмата]',
  taxNumber: '[ЕДБ]',
  manager: '[Управител]',
  role: '[Управител]',
};

/** Draft key / version used to carry a public document form into the Terminal. */
export const docDraftKey = (route) => `doc:${route}`;
export const DOC_DRAFT_VERSION = 1;
export const DOC_DRAFT_MAX_AGE = 24 * 60 * 60 * 1000;
