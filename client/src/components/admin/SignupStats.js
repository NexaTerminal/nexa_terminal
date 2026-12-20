import { useEffect, useState } from 'react';
import axios from 'axios';
import styles from './SignupStats.module.css';

// Weekly sign-ups by source (LinkedIn, Facebook, Google, direct…) and method
// (email / Google), plus how many went on to create a company profile.
const SOURCE_LABEL = { direct: 'Директно', unknown: 'Непознато (пред следење)' };
const METHOD_LABEL = { email: 'Е-пошта', google: 'Google' };

const fmtWeek = (iso) => {
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('mk-MK', { day: 'numeric', month: 'short', timeZone: 'UTC' });
};

const breakdown = (obj, labels = {}) =>
  Object.entries(obj || {})
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${labels[k] || k} ${v}`)
    .join(' · ');

export default function SignupStats({ token }) {
  const [excludeTest, setExcludeTest] = useState(true);
  const [weeks, setWeeks] = useState(12);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    axios.get('/api/admin/signup-stats', {
      params: { weeks, excludeTest: excludeTest ? 1 : 0 },
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => { if (!cancelled) setData(res.data); })
      .catch(err => { if (!cancelled) setError(err.response?.data?.message || err.message); });
    return () => { cancelled = true; };
  }, [token, weeks, excludeTest]);

  const t = data?.totals;
  const rate = t && t.signups ? Math.round((t.profiles / t.signups) * 100) : 0;

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h3 className={styles.title}>Регистрации и профили</h3>
        <div className={styles.controls}>
          <select value={weeks} onChange={e => setWeeks(Number(e.target.value))}>
            <option value={4}>4 недели</option>
            <option value={12}>12 недели</option>
            <option value={52}>52 недели</option>
          </select>
          <label>
            <input type="checkbox" checked={excludeTest} onChange={e => setExcludeTest(e.target.checked)} />
            {' '}Без тест сметки
          </label>
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {t && (
        <>
          <div className={styles.summary}>
            <span><b>{t.signups}</b> регистрации</span>
            <span><b>{t.profiles}</b> креирале профил ({rate}%)</span>
            {excludeTest && data.excludedTestAccounts > 0 && (
              <span className={styles.muted}>{data.excludedTestAccounts} тест/админ сметки исклучени</span>
            )}
          </div>
          <div className={styles.muted}>Извор: {breakdown(t.bySource, SOURCE_LABEL) || '—'}</div>
          <div className={styles.muted}>Начин: {breakdown(t.byMethod, METHOD_LABEL) || '—'}</div>

          {data.weeks.length > 0 && (
            <table className={styles.table}>
              <thead>
                <tr><th>Недела од</th><th>Регистрации</th><th>Профили</th><th>Извор</th><th>Начин</th></tr>
              </thead>
              <tbody>
                {data.weeks.map(w => (
                  <tr key={w.week}>
                    <td>{fmtWeek(w.week)}</td>
                    <td>{w.signups}</td>
                    <td>{w.profiles}</td>
                    <td>{breakdown(w.bySource, SOURCE_LABEL)}</td>
                    <td>{breakdown(w.byMethod, METHOD_LABEL)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
