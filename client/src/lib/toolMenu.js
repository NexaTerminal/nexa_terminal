import { PUBLIC_TOOLS, HUB, listPublicDocs } from '../data/publicTools';
import { GROUPS, PEEKS, peekPath } from '../data/publicCatalog';
import documentCategories from '../data/documentCategories.json';
import { AI_AGENTS } from '../config/aiAgents';
import { AI_SAMPLE_AGENTS } from '../data/aiSamples';

/**
 * The grouped „Алатки" menu (strip dropdowns + mobile menu + hub):
 * Калкулатори · Документи · AI Тим · Усогласеност · Проверки · Курсеви · Во Терминалот.
 * Each group: { id, label, path, items: [{ label, to, note? }] }.
 */
const docs = listPublicDocs(documentCategories);
const docCats = [...new Map(docs.map((d) => [d.categoryId, d])).values()]
  .map((d) => ({ label: d.categoryTitle, to: `/alatki/dokumenti#${String(d.categoryId).trim()}`, note: `${docs.filter((x) => x.categoryId === d.categoryId).length}` }));

const itemsFor = (g) => {
  switch (g.id) {
    case 'kalkulatori':
      return PUBLIC_TOOLS.filter((t) => t.kind === 'calculator').map((t) => ({ label: t.strip, to: t.path }));
    case 'dokumenti':
      return [...docCats, { label: `Сите документи (${docs.length}) →`, to: g.path }];
    case 'ai-tim':
      return AI_SAMPLE_AGENTS.map((k) => AI_AGENTS.find((a) => a.key === k)).filter(Boolean)
        .map((a) => ({ label: `${a.name} — ${a.role}`, to: `${g.path}#${a.key}` }));
    default:
      return PEEKS.filter((p) => p.group === g.id).map((p) => ({ label: p.title, to: peekPath(p), note: p.external ? 'без регистрација' : null }));
  }
};

export const TOOL_MENU = GROUPS.map((g) => ({ id: g.id, label: g.label, labelEn: g.labelEn, path: g.path, items: itemsFor(g) }));
export const TOOLS_HUB_PATH = HUB.path;
