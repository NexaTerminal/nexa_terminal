import styles from './ServiceIllustration.module.css';

/**
 * Topic illustrations for the „Услуги" pages — inline SVG line art in the
 * site palette (no external images, crisp at any size, theme-consistent).
 * Each scene sits on the same soft circle so the set reads as one family.
 */

const Frame = ({ children, label }) => (
  <svg className={styles.svg} viewBox="0 0 360 240" role="img" aria-label={label}>
    <circle className={styles.halo} cx="180" cy="120" r="108" />
    <circle className={styles.ring} cx="180" cy="120" r="116" />
    {children}
  </svg>
);

// Org chart: organisational development.
const OrgDevelopment = ({ label }) => (
  <Frame label={label}>
    <path className={styles.line} d="M180 92v18M120 110h120M120 110v18M180 110v18M240 110v18M120 152v14M100 166h40M100 166v10M140 166v10" />
    <g className={styles.float}>
      <rect className={styles.cardAccent} x="152" y="60" width="56" height="32" rx="8" />
      <circle className={styles.dotLight} cx="170" cy="76" r="5" />
      <path className={styles.lineWhite} d="M180 76h16" />
    </g>
    <rect className={styles.card} x="96" y="128" width="48" height="26" rx="7" />
    <rect className={styles.card} x="156" y="128" width="48" height="26" rx="7" />
    <rect className={styles.card} x="216" y="128" width="48" height="26" rx="7" />
    <circle className={styles.accentDot} cx="100" cy="182" r="7" />
    <circle className={styles.accentDot} cx="140" cy="182" r="7" />
    <path className={styles.lineLight} d="M168 141h24M228 141h24M108 141h24" />
    <path className={styles.soft} d="M196 184h68M196 198h48" />
  </Frame>
);

// Hub: briefcase with a checklist — services overall.
const Hub = ({ label }) => (
  <Frame label={label}>
    <rect className={styles.card} x="108" y="88" width="144" height="100" rx="12" />
    <path className={styles.line} d="M156 88V76a8 8 0 0 1 8-8h32a8 8 0 0 1 8 8v12M108 124h144" />
    <rect className={styles.cardAccent} x="168" y="116" width="24" height="16" rx="4" />
    <g className={styles.float}>
      <rect className={styles.card} x="218" y="52" width="74" height="70" rx="8" />
      <path className={styles.accentLine} d="M230 70l5 5 9-9M230 88l5 5 9-9M230 106l5 5 9-9" />
      <path className={styles.lineLight} d="M252 72h28M252 90h28M252 108h20" />
    </g>
    <path className={styles.soft} d="M124 150h40M124 164h60M196 150h40" />
  </Frame>
);

const SCENES = {
  'organizaciski-razvoj': OrgDevelopment,
  hub: Hub,
};

export default function ServiceIllustration({ slug, label = '', size = 'lg' }) {
  const Scene = SCENES[slug] || Hub;
  return (
    <div className={`${styles.wrap} ${size === 'sm' ? styles.sm : ''}`}>
      <Scene label={label} />
    </div>
  );
}
