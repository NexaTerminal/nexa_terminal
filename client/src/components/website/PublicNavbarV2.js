import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { isLeadsStorefront } from '../../lib/storefront';
import { useLanguage } from '../../contexts/LanguageContext';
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
    ...(isLeadsStorefront() ? [] : [{ to: '/uslugi', label: isMk ? 'Услуги' : 'Services' }]),
    { to: '/blog', label: t('nav.blog') },
    { to: '/contact', label: t('nav.contact') }
  ];
  // „Проверки" — free self-assessment tools (nexa.mk only), shown next to „Услуги".
  const checks = isLeadsStorefront() ? [] : [
    { to: '/test-biznis', label: 'Каков бизнис ми одговара?', sub: 'Претприемач или вработен, таленти и насоки за бизнис' },
    { to: '/procenka-biznis', label: 'Колку вреди мојот бизнис?', sub: 'Индикативна проценка на вредноста во опсег од–до' },
    { to: '/kalkulator-plata', label: 'Калкулатор бруто – нето плата', sub: 'Придонеси, данок и каде оди секој денар' },
  ];
  const [checksOpen, setChecksOpen] = useState(false);
  const checksRef = useRef(null);
  useEffect(() => {
    if (!checksOpen) return undefined;
    const close = (e) => { if (checksRef.current && !checksRef.current.contains(e.target)) setChecksOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [checksOpen]);
  const checksMenu = checks.length > 0 && (
    <div className={styles.dropdown} ref={checksRef}
      onMouseEnter={() => setChecksOpen(true)} onMouseLeave={() => setChecksOpen(false)}>
      <button type="button" className={`${styles.navLink} ${styles.dropBtn}`} aria-haspopup="true" aria-expanded={checksOpen}
        onClick={() => setChecksOpen((v) => !v)}>
        {isMk ? 'Проверки' : 'Checks'} <span className={styles.caret}>▾</span>
      </button>
      {checksOpen && (
        <div className={styles.dropMenu} role="menu">
          {checks.map((c) => (c.to
            ? <Link key={c.label} to={c.to} role="menuitem" className={styles.dropItem} onClick={() => setChecksOpen(false)}><strong>{c.label}</strong><span>{c.sub}</span></Link>
            : <div key={c.label} className={`${styles.dropItem} ${styles.dropSoon}`}><strong>{c.label}</strong><span>{c.sub}</span></div>))}
        </div>
      )}
    </div>
  );

  return (
    <nav className={styles.navbar} aria-label="Primary">
      <div className={styles.inner}>
        <Link to="/" className={styles.logo} aria-label="Nexa">
          <img src="/nexa-logo-navbar.png" alt="Nexa" />
        </Link>
        <div className={styles.nav}>
          {links.map((l, i) => (
            <span key={l.to} className={styles.navGroup}>
              <Link to={l.to} className={styles.navLink}>{l.label}</Link>
              {i === 0 && checksMenu}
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
            {i === 0 && checks.length > 0 && (
              <>
                <div className={styles.mobileHeading}>{isMk ? 'Проверки' : 'Checks'}</div>
                {checks.map((c) => (c.to
                  ? <Link key={c.label} to={c.to} className={styles.mobileSub} onClick={() => setOpen(false)}>{c.label}</Link>
                  : <div key={c.label} className={`${styles.mobileSub} ${styles.dropSoon}`}>{c.label} · наскоро</div>))}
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
    </nav>
  );
}
