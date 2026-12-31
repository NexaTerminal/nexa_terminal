import { useState } from 'react';
import s from '../BusinessTest.module.css';

// Five steps: strongly A · A · neutral · B · strongly B
const SCALE = [
  { v: 0, label: 'Многу А', size: 'lg' },
  { v: 1, label: 'А', size: 'md' },
  { v: 2, label: 'Неутрално', size: 'sm' },
  { v: 3, label: 'Б', size: 'md' },
  { v: 4, label: 'Многу Б', size: 'lg' },
];

export default function PairQuestion({ question, value, onPick, busy }) {
  const [hover, setHover] = useState(null);
  const lean = hover ?? value ?? 2;
  return (
    <div className={`${s.pair} ${s.pairCompact}`}>
      <div className={s.statements}>
        <div className={`${s.statement} ${lean < 2 ? s.statementOn : ''}`}><span className={s.badge}>А</span><p>{question.a}</p></div>
        <div className={s.or}>или</div>
        <div className={`${s.statement} ${lean > 2 ? s.statementOn : ''}`}><span className={s.badge}>Б</span><p>{question.b}</p></div>
      </div>
      <div className={s.scale} role="radiogroup" aria-label={`А: ${question.a} Б: ${question.b}`}>
        {SCALE.map((o) => (
          <button
            key={o.v} type="button" role="radio" aria-checked={value === o.v} disabled={busy}
            className={`${s.dot} ${s[`dot_${o.size}`]} ${value === o.v ? s.dotOn : ''}`}
            onMouseEnter={() => setHover(o.v)} onMouseLeave={() => setHover(null)}
            onClick={() => onPick(o.v)}
          >
            <span className={s.dotMark} />
            <span className={s.dotLabel}>{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
