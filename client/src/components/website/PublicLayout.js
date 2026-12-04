import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import PublicNavbarV2 from './PublicNavbarV2';
import PublicFooterV2 from './PublicFooterV2';
import '../../styles/website/brand.css';

/** /alatki pages are Macedonian-only (Macedonian law, forms and calculators). */
function MkOnlyNotice() {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const { changeLanguage } = useLanguage();
  if (!pathname.startsWith('/alatki') || (i18n.language || 'mk') === 'mk') return null;
  return (
    <div className="nexa-mk-only" role="note">
      These tools follow Macedonian law and are available in Macedonian only.{' '}
      <button type="button" onClick={() => changeLanguage('mk')}>Switch to Macedonian</button>
    </div>
  );
}

export default function PublicLayout({ children }) {
  useEffect(() => {
    document.body.classList.add('nexa-public');
    return () => document.body.classList.remove('nexa-public');
  }, []);

  return (
    <>
      <a href="#main" className="nexa-skip">Skip to content</a>
      <PublicNavbarV2 />
      <MkOnlyNotice />
      <main id="main">{children}</main>
      <PublicFooterV2 />
    </>
  );
}
