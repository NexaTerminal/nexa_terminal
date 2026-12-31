import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import TerminalShell from '../../../components/terminal/TerminalShell';
import { PUBLIC_TOOLS } from '../../../data/publicTools';
import { GROUPS } from '../../../data/publicCatalog';
import styles from './PublicToolsFunnel.module.css';

/**
 * Admin: „Јавни алатки — функел" (tasks/public-tools-plan.md §7.3).
 * Distinct anonymous visitors per tool and step: view → start → complete →
 * gate (clicked print / continue) → signup page → signed up / logged in → resumed.
 * Counts only — no inputs are ever collected.
 */
const API = `${process.env.REACT_APP_API_URL || 'http://localhost:5002/api'}/public/tool-events/admin/funnel`;
const STEPS = [
  ['view', 'Прегледи'],
  ['start', 'Започнале'],
  ['complete', 'Добиле резултат'],
  ['gate', 'Кликнале печати / продолжи'],
  ['signup_view', 'Страница за регистрација'],
  ['signup', 'Нови корисници'],
  ['login', 'Постоечки (најава)'],
  ['resumed', 'Вратени во Терминалот'],
];
const TOOL_ROWS = [
  ...PUBLIC_TOOLS.filter((t) => t.strip).map((t) => [t.id, t.strip]),
  ...GROUPS.filter((g) => ['usoglasenost', 'proverki', 'kursevi', 'vo-terminalot'].includes(g.id)).map((g) => [g.id, `${g.label} (прегледи)`]),
];
const pct = (a, b) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '—');

export default function PublicToolsFunnel() {
  const { token } = useAuth();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetch(`${API}?days=${days}`, { headers: { Authorization: `Bearer ${token}` } });
      const d = await res.json();
      if (!d.success) throw new Error(d.message || 'Грешка');
      setData(d);
    } catch (e) {
      setError(e.message || 'Грешка при вчитување.');
    }
  }, [days, token]);
  useEffect(() => { if (token) load(); }, [token, load]);

  const count = (tool, step) => data?.byStep.find((x) => x.tool === tool && x.step === step)?.count || 0;
  const sources = data ? [...new Set(data.bySource.map((x) => x.src))] : [];
  const srcCount = (src, step) => data.bySource.find((x) => x.src === src && x.step === step)?.count || 0;

  return (
    <TerminalShell>
      <div className={styles.page}>
        <div className={styles.head}>
          <h1 className={styles.title}>Јавни алатки — функел</h1>
          <div className={styles.range}>
            {[7, 30, 90].map((d) => (
              <button key={d} type="button" className={d === days ? styles.rangeOn : styles.rangeOff} onClick={() => setDays(d)}>{d} дена</button>
            ))}
          </div>
        </div>
        <p className={styles.small}>
          Различни анонимни посетители по алатка и чекор. Не се собира ништо од внесеното во алатките; „Нови корисници" и
          „Вратени" се бројат кога некој по регистрацијата ја продолжи пресметката во Терминалот.
        </p>
        {error && <div className={styles.error}>{error}</div>}

        {data && (
          <>
            <div className={styles.scroll}>
              <table className={styles.table}>
                <thead>
                  <tr><th>Алатка</th>{STEPS.map(([, l]) => <th key={l}>{l}</th>)}<th>Регистрации / прегледи</th></tr>
                </thead>
                <tbody>
                  {TOOL_ROWS.map(([id, label]) => (
                    <tr key={id}>
                      <td>{label}</td>
                      {STEPS.map(([s]) => <td key={s}>{count(id, s)}</td>)}
                      <td>{pct(count(id, 'signup'), count(id, 'view'))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2 className={styles.h2}>По извор (?src=)</h2>
            {sources.length === 0 ? <p className={styles.small}>Нема податоци.</p> : (
              <table className={styles.table}>
                <thead><tr><th>Извор</th><th>Прегледи</th><th>Кликнале печати / продолжи</th></tr></thead>
                <tbody>
                  {sources.map((src) => (
                    <tr key={src}><td>{src}</td><td>{srcCount(src, 'view')}</td><td>{srcCount(src, 'gate')}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className={styles.small}>„Документи" ги збира сите јавни документи; „Усогласеност", „Кој бизнис", „Како да работам" и „Вредност на бизнис" имаат и свои подетални функели.</p>
          </>
        )}
      </div>
    </TerminalShell>
  );
}
