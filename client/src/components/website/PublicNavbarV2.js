import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { isLeadsStorefront } from '../../lib/storefront';
import { useLanguage } from '../../contexts/LanguageContext';
import ToolStrip from './ToolStrip';
import { HUB } from '../../data/publicTools';
import { TOOL_MENU } from '../../lib/toolMenu';
import styles from './PublicNavbarV2.module.css';

export default function PublicNavbarV2() {
  const { t } = useTranslation('website');
  const [open, setOpen] = useState(false);
  const lang = i18n.language || 'mk';
  const isMk = lang === 'mk';
  // Go through LanguageContext (it owns the public-site language and re-applies
  // it on every navigation); calling i18n directly was reverted on the next page.
  const { changeLanguage } = useLanguage();
  const switchLang = (lng) => changeLanguage(lng);

  // Storefronts stay minimal: Landing (logo) · Услуги · Blog · Contact.
  // Plans live on the homepage (#paketi); /pricing redirects there.
  // „Услуги" (consulting) is a nexa.mk offer — not shown on leads.nexa.mk.
  const links = [
    ...(isLeadsStorefront() ? [] : [{ to: '/uslugi/organizaciski-razvoj', label: isMk ? 'Услуги' : 'Services' }]),
    { to: '/blog', label: t('nav.blog') },
    { to: '/contact', label: t('nav.contact') }
  ];
  // „Алатки" groups (same as the ToolStrip) —
  // listed in the mobile menu too. Macedonian nexa.mk only.
  const tools = isLeadsStorefront() ? [] : [
    ...TOOL_MENU.map((g) => ({ to: g.path, label: isMk ? g.label : g.labelEn })),
    { to: HUB.path, label: isMk ? 'Сите алатки →' : 'All tools →' },
  ];

  return (
    <>
    <nav className={styles.navbar} aria-label="Primary">
      <div className={styles.inner}>
        <Link to="/" className={styles.logo} aria-label="Nexa">
          <img src="/nexa-logo-navbar.png" alt="Nexa" />
        </Link>
        <div className={styles.nav}>
          {links.map((l) => (
            <span key={l.to} className={styles.navGroup}>
              <Link to={l.to} className={styles.navLink}>{l.label}</Link>
            </span>
          ))}
        </div>
        <div className={styles.right}>
          <div className={styles.langSwitch} role="group" aria-label="Language">
            <button
              type="button"
              className={`${styles.langBtn} ${lang === 'mk' ? styles.langBtnActive : ''}`}
              onClick={() => switchLang('mk')}
            >MK</button>
            <button
              type="button"
              className={`${styles.langBtn} ${lang === 'en' ? styles.langBtnActive : ''}`}
              onClick={() => switchLang('en')}
            >EN</button>
          </div>
          <Link to="/login" className={styles.loginBtn}>{t('nav.terminalLogin')}</Link>
          <button
            className={`${styles.hamburger} ${open ? styles.hamburgerOpen : ''}`}
            aria-label={t('nav.menu')}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
      <div className={`${styles.mobileMenu} ${open ? styles.open : ''}`}>
        {links.map((l, i) => (
          <span key={l.to}>
            <Link to={l.to} onClick={() => setOpen(false)}>{l.label}</Link>
            {i === 0 && tools.length > 0 && (
              <>
                <div className={styles.mobileHeading}>{isMk ? 'Алатки' : 'Tools'}</div>
                {tools.map((c) => <Link key={c.to} to={c.to} className={styles.mobileSub} onClick={() => setOpen(false)}>{c.label}</Link>)}
              </>
            )}
          </span>
        ))}
        <div className={styles.mobileLangSwitch} role="group" aria-label="Language">
          <button
            type="button"
            className={`${styles.langBtn} ${lang === 'mk' ? styles.langBtnActive : ''}`}
            onClick={() => switchLang('mk')}
          >MK</button>
          <button
            type="button"
            className={`${styles.langBtn} ${lang === 'en' ? styles.langBtnActive : ''}`}
            onClick={() => switchLang('en')}
          >EN</button>
        </div>
        <Link to="/login" className={styles.loginBtn} onClick={() => setOpen(false)}>{t('nav.terminalLogin')}</Link>
      </div>
      <ToolStrip variant="desktop" />
    </nav>
    <ToolStrip variant="mobile" />
    </>
  );
}
