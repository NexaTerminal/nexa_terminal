import { Link } from 'react-router-dom';
import { Faq, AsideCard } from './ToolHero';
import styles from './PublicTools.module.css';

/** Internal paths use the router; full URLs open as normal links. */
export function SmartLink({ to, className, children }) {
  return /^https?:/.test(to)
    ? <a href={to} className={className}>{children}</a>
    : <Link to={to} className={className}>{children}</Link>;
}

/**
 * Main-column copy from data/pageContent.js: sections, related links and FAQ.
 * Used on the free-tool pages, topic pages, contact, accountants and blog.
 */
export function PageSections({ c, faqTitle = 'Најчести прашања' }) {
  if (!c) return null;
  return (
    <>
      {(c.sections || []).map((sec) => (
        <section key={sec.h} className={styles.prose}>
          <h2>{sec.h}</h2>
          {sec.p.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
        </section>
      ))}
      {c.links?.length > 0 && (
        <section className={styles.prose}>
          <h2>Поврзано</h2>
          <div className={styles.linkCards}>
            {c.links.map((l) => (
              <SmartLink key={l.to} to={l.to} className={styles.linkCard}>
                <span>{l.label}</span><span aria-hidden="true">→</span>
              </SmartLink>
            ))}
          </div>
        </section>
      )}
      {c.faq?.length > 0 && (
        <section className={styles.prose}>
          <h2>{faqTitle}</h2>
          <Faq items={c.faq} />
        </section>
      )}
    </>
  );
}

/** „Накратко" side box from the page's facts, with an optional action and related pages. */
export function PageAside({ c, children, related, relatedTitle, more }) {
  return (
    <AsideCard facts={c?.facts || []} related={related} relatedTitle={relatedTitle} more={more}>
      {children}
    </AsideCard>
  );
}
