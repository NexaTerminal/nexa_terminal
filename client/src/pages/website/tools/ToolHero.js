import { Link } from 'react-router-dom';
import styles from './PublicTools.module.css';

/**
 * Hero for every public /alatki page: breadcrumbs, eyebrow, H1, lead, meta chips and
 * actions on the left; the page's photo (with Unsplash credit) on the right.
 * Without a photo it stays a single column, as before.
 *
 * crumbs: [[label, to], …] — the last one is the current page (no link).
 * image: result of toolImage() or null.
 */
export default function ToolHero({ crumbs = [], eyebrow, title, lead, meta = [], note, actions, image }) {
  const chips = meta.filter(Boolean);
  return (
    <header className={image ? styles.hero : styles.heroPlain}>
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
      {image && (
        <figure className={styles.heroFig}>
          <img
            src={image.hero}
            {...(image.heroSet ? { srcSet: image.heroSet, sizes: '(max-width: 860px) 100vw, 420px' } : {})}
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
      )}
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
