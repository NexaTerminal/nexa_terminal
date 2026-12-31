import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import Icon from '../../../components/website/Icon';
import { continueInTerminal } from '../../../lib/pendingTool';
import s from '../BusinessTest.module.css';
import c from './Career.module.css';
import { TESTS, DISCLAIMER } from './config';
import { countEvent } from './api';

export const Meter = ({ value, label }) => <progress className={c.meter} value={value} max="100" aria-label={label} />;

/** Keep the plan: opens in the Terminal ready to print (free signup when logged out). */
export function PlanCta({ T, data, title, text }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const open = () => {
    countEvent('cta_click', { sid: data.sid });
    continueInTerminal({ tool: T.tool, version: 1, inputs: { result: data.result }, terminalPath: `/terminal/plan/${T.id}`, loggedIn: !!currentUser, navigate });
  };
  return (
    <section className={`${c.plan} ${c.noPrint}`}>
      <div><h2>{title}</h2><p>{text}</p></div>
      <button type="button" className="nexa-btn nexa-btn-accent nexa-btn-lg" onClick={open}>
        {currentUser ? 'Отворете го планот' : 'Земете го планот — бесплатна сметка'} <Icon name="arrowRight" size={18} />
      </button>
    </section>
  );
}

export function OtherTest({ T, sid }) {
  const other = TESTS[T.other.to];
  return (
    <section className={`${c.other} ${c.noPrint}`}>
      <div><h2>{T.other.title}</h2><p>{T.other.text}</p></div>
      <Link className="nexa-btn nexa-btn-secondary" to={`${other.path}?src=${T.tool}`} onClick={() => countEvent('other_test', { sid })}>{T.other.cta}</Link>
    </section>
  );
}

export function ShareRow({ T, data, onRetake }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${T.path}/r/${data.share}`;
  const text = encodeURIComponent(`${T.shareText(data.result)} ${url}`);
  const shared = () => countEvent('share', { sid: data.sid });
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch (_) { /* no clipboard */ }
    shared();
  };
  return (
    <section className={`${s.block} ${c.noPrint}`}>
      <h2 className={c.h2}>Споделете го резултатот</h2>
      <p className={s.muted}>Во линкот се само насловите и процентите, без Вашите одговори.</p>
      <div className={s.shareRow}>
        <button type="button" className={s.linkBtn} onClick={copy}>{copied ? 'Линкот е копиран ✓' : 'Копирајте линк'}</button>
        <a className={s.shareLink} href={`viber://forward?text=${text}`} onClick={shared}>Viber</a>
        <a className={s.shareLink} href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer" onClick={shared}>WhatsApp</a>
        <a className={s.shareLink} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" onClick={shared}>Facebook</a>
      </div>
      <div className={s.footerRow}>
        <button type="button" className={s.linkBtn} onClick={() => { countEvent('retake', { sid: data.sid }); onRetake(); }}>Направете го тестот повторно</button>
      </div>
      <p className={s.disclaimer}>{DISCLAIMER}</p>
    </section>
  );
}
