import { Link } from 'react-router-dom';
import styles from './PublicTools.module.css';

/**
 * Hero for every public /alatki page: the page's photo runs full width behind a
 * frosted-glass panel with breadcrumbs, eyebrow, H1, lead, meta chips and actions.
 * Without a photo it stays a plain single column, as before.
 *
 * crumbs: [[label, to], …] — the last one is the current page (no link).
 * image: result of toolImage() or null.
 */
export default function ToolHero({ crumbs = [], eyebrow, title, lead, meta = [], note, actions, image }) {
  const chips = meta.filter(Boolean);
  const text = (
      <div className={styles.heroText}>
        {crumbs.length > 0 && (
          <nav className={styles.crumbs} aria-label="Патека">
            {crumbs.map(([label, to], i) => (
              <span key={label}>
                {i > 0 && ' / '}
                {i < crumbs.length - 1 && to ? <Link to={to}>{label}</Link> : <span>{label}</span>}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        <h1 className={styles.h1}>{title}</h1>
        {lead && <p className={styles.lead}>{lead}</p>}
        {chips.length > 0 && (
          <ul className={styles.chips}>{chips.map((c) => <li key={c}>{c}</li>)}</ul>
        )}
        {note && <p className={styles.gate}>{note}</p>}
        {actions && <div className={styles.heroActions}>{actions}</div>}
      </div>
  );
  if (!image) return <header className={styles.heroPlain}>{text}</header>;
  return (
    <header className={styles.hero}>
        <figure className={styles.heroFig}>
          <img
            src={image.hero}
            {...(image.heroSet ? { srcSet: image.heroSet, sizes: '100vw' } : {})}
            alt={image.alt}
            width={image.local ? 640 : 960}
            height={image.local ? 427 : 720}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
          />
          {image.credit && (
            <figcaption>
              Фото: {image.creditHref
                ? <a href={image.creditHref} target="_blank" rel="noopener noreferrer">{image.credit}</a>
                : image.credit}
              {' / '}<a href={image.unsplashHref} target="_blank" rel="noopener noreferrer">Unsplash</a>
            </figcaption>
          )}
        </figure>
      <div className={styles.heroInner}>{text}</div>
    </header>
  );
}

/** Numbered steps („Како функционира"). */
export function Steps({ items }) {
  return (
    <ol className={styles.steps}>
      {items.map((x, i) => (
        <li key={x}><span className={styles.stepNo} aria-hidden="true">{i + 1}</span><span>{x}</span></li>
      ))}
    </ol>
  );
}

/** Check list („Што добивате"). */
export function Checks({ items }) {
  return <ul className={styles.checks}>{items.map((x) => <li key={x}>{x}</li>)}</ul>;
}

/** FAQ accordion. */
export function Faq({ items }) {
  return (
    <div className={styles.faqList}>
      {items.map((f) => (
        <details key={f.q} className={styles.faq}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/**
 * Two-column body under the hero: content on the left, a sticky „Накратко" box on the right
 * (key facts, the main action, related pages with thumbnails). Stacks on narrow screens.
 */
export function ToolBody({ aside, children }) {
  return (
    <div className={aside ? styles.body : styles.bodySingle}>
      <div className={styles.bodyMain}>{children}</div>
      {aside && <aside className={styles.aside}>{aside}</aside>}
    </div>
  );
}

/** Side box. facts: [[label, value], …]; related: [{ to, title, img }]. */
export function AsideCard({ title = 'Накратко', facts = [], children, related = [], relatedTitle, more }) {
  const rows = facts.filter(([, v]) => v);
  return (
    <>
      <div className={styles.asideCard}>
        <p className={styles.asideTitle}>{title}</p>
        {rows.length > 0 && (
          <dl className={styles.facts}>
            {rows.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        )}
        {children}
      </div>
      {related.length > 0 && (
        <div className={styles.asideRelated}>
          {relatedTitle && <p className={styles.asideTitle}>{relatedTitle}</p>}
          <ul>
            {related.map((r) => (
              <li key={r.to}>
                <Link to={r.to}>
                  {r.img ? <img src={r.img} alt="" loading="lazy" width="56" height="42" /> : <span className={styles.relDot} aria-hidden="true" />}
                  <span>{r.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          {more && <Link to={more[1]} className={styles.relMore}>{more[0]}</Link>}
        </div>
      )}
    </>
  );
}

/** Numbered cards for the areas a check covers. */
export function AreaGrid({ items }) {
  return (
    <ol className={styles.areaGrid}>
      {items.map((a, i) => (
        <li key={a}><span className={styles.areaNo} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{a}</li>
      ))}
    </ol>
  );
}
