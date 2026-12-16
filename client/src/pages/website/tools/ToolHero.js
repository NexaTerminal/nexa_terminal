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
