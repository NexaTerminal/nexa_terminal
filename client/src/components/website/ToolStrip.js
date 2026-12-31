import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import i18n from '../../i18n/i18n';
import { isLeadsStorefront } from '../../lib/storefront';
import { TOOL_MENU, TOOLS_HUB_PATH } from '../../lib/toolMenu';
import styles from './ToolStrip.module.css';

/**
 * „Алатки" — the slim second navbar on public nexa.mk pages, grouped:
 * Калкулатори · Документи · AI Тим · Усогласеност · Проверки · Курсеви · Во Терминалот.
 * Desktop: each group opens a dropdown on hover/focus (click goes to the group page).
 * Mobile: a scrollable row of group links. On English pages the group names are
 * in English (the tools themselves are Macedonian). Not on leads.nexa.mk or
 * one-off respondent pages.
 *
 * `variant`: 'desktop' renders inside the sticky navbar; 'mobile' below it.
 */
const HIDDEN_PREFIXES = ['/login', '/karakter/', '/interview/', '/dokument/', '/predmet/', '/ponuda/', '/badge/', '/f/', '/test-biznis/r/', '/test-rabota/r/', '/join'];
const inGroup = (pathname, g) => pathname === g.path || pathname.startsWith(`${g.path}/`)
  || g.items.some((i) => !i.to.includes('#') && (pathname === i.to || pathname.startsWith(`${i.to}/`)));

export default function ToolStrip({ variant }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(null);
  useEffect(() => { setOpen(null); }, [pathname]);
  const isMk = (i18n.language || 'mk') === 'mk';
  if (isLeadsStorefront() || HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return null;
  const desktop = variant !== 'mobile';

  return (
    <div className={`${styles.strip} ${desktop ? styles.desktop : styles.mobile}`}>
      <div className={styles.inner}>
        <Link to={TOOLS_HUB_PATH} className={styles.label}>{isMk ? 'Алатки' : 'Tools'}</Link>
        <div className={styles.links} onMouseLeave={() => setOpen(null)}>
          {TOOL_MENU.map((g) => (
            <div
              key={g.id}
              className={styles.group}
              onMouseEnter={desktop ? () => setOpen(g.id) : undefined}
              onFocus={desktop ? () => setOpen(g.id) : undefined}
            >
              <Link to={g.path} className={inGroup(pathname, g) ? styles.active : styles.link} aria-haspopup={desktop ? 'true' : undefined} aria-expanded={desktop ? open === g.id : undefined}>
                {isMk ? g.label : g.labelEn}
              </Link>
              {desktop && open === g.id && (
                <div className={styles.menu} role="menu">
                  {g.items.map((i) => (
                    <Link key={i.to + i.label} to={i.to} role="menuitem" className={styles.menuItem} onClick={() => setOpen(null)}>
                      <span>{i.label}</span>
                      {i.note && <em>{i.note}</em>}
                    </Link>
                  ))}
                  <Link to={g.path} className={styles.menuAll} onClick={() => setOpen(null)}>{isMk ? `Сите: ${g.label}` : `All: ${g.labelEn}`} →</Link>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
