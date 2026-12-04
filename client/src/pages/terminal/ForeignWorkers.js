import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import TerminalShell from '../../components/terminal/TerminalShell';
import styles from './ForeignWorkers.module.css';

/**
 * „Најди странски работници" (Човечки ресурси).
 * Worker / agency registrations from immigration.mk, auto-published anonymized.
 * Any logged-in company can request a listing's contact: it is emailed to them
 * and the listing becomes „Преземено" for everyone else.
 */

const fmt = (d) => (d ? new Date(d).toLocaleDateString('mk-MK', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
const mkPlural = (n, one, few) => (n % 10 === 1 && n % 100 !== 11 ? one : few);
const timeAgo = (d) => {
  if (!d) return '';
  const min = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (min < 1) return 'штотуку';
  if (min < 60) return `пред ${min} ${mkPlural(min, 'минута', 'минути')}`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `пред ${hr} ${mkPlural(hr, 'час', 'часа')}`;
  const day = Math.floor(hr / 24);
  return day < 30 ? `пред ${day} ${mkPlural(day, 'ден', 'дена')}` : fmt(d);
};

const TYPE_FILTERS = [
  { key: '', label: 'Сите' },
  { key: 'individual', label: 'Поединци' },
  { key: 'group', label: 'Групи' },
  { key: 'agency', label: 'Агенции' },
];

export default function ForeignWorkers() {
  const { token, currentUser } = useAuth();
  const auth = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);
  const isAdmin = currentUser?.role === 'admin';

  const [items, setItems] = useState([]);
  const [labels, setLabels] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sector, setSector] = useState('');
  const [type, setType] = useState('');
  const [hideTaken, setHideTaken] = useState(false);
  const [detail, setDetail] = useState(null);
  const [requestFor, setRequestFor] = useState(null);
  const [toast, setToast] = useState(null);
  const [importing, setImporting] = useState(false);

  const L = (field, key) => labels?.[field]?.[key] || key || '';

  const load = () => {
    setLoading(true);
    axios.get('/api/foreign-workers', auth)
      .then((r) => { setItems(r.data?.items || []); setLabels(r.data?.labels || {}); setLoadError(''); })
      .catch(() => setLoadError('Огласите не можеа да се вчитаат. Обидете се повторно.'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [auth]); // eslint-disable-line react-hooks/exhaustive-deps

  const replaceItem = (item) => setItems((prev) => prev.map((x) => (x._id === item._id ? item : x)));

  const sectorsInUse = useMemo(() => {
    const set = new Set();
    items.forEach((i) => (i.sectors || []).forEach((s) => set.add(s)));
    return Array.from(set);
  }, [items]);

  const visible = items.filter((i) =>
    (!sector || (i.sectors || []).includes(sector)) &&
    (!type || i.applicantType === type) &&
    (!hideTaken || i.status === 'open'));

  const openCount = items.filter((i) => i.status === 'open').length;

  const submitRequest = async (note) => {
    const target = requestFor;
    try {
      const r = await axios.post(`/api/foreign-workers/${target._id}/request-contact`, { note }, auth);
      replaceItem(r.data.item);
      setRequestFor(null);
      setDetail(null);
      setToast({ ok: true, text: `Контактот е испратен на ${currentUser?.email}. Проверете ја е-поштата (и спам папката).` });
    } catch (err) {
      const code = err.response?.data?.code;
      if (code === 'NOT_AVAILABLE') {
        replaceItem({ ...target, status: 'taken' });
        setRequestFor(null);
      }
      setToast({ ok: false, text: err.response?.data?.message || 'Грешка. Обидете се повторно.' });
    }
  };

  const adminStatus = async (item, status) => {
    try {
      const r = await axios.post(`/api/admin/foreign-workers/${item._id}/status`, { status }, auth);
      replaceItem(r.data.item);
      if (detail?._id === item._id) setDetail(r.data.item);
    } catch (err) {
      setToast({ ok: false, text: err.response?.data?.message || 'Грешка.' });
    }
  };

  const runImport = async () => {
    setImporting(true);
    try {
      const r = await axios.post('/api/admin/foreign-workers/import', { days: 15 }, auth);
      const d = r.data;
      setToast({ ok: true, text: `Увоз (${d.days} дена): пронајдени ${d.matched}, објавени ${d.worker_posted}, веќе постојат ${d.duplicate}, неуспешни ${d.failed + d.worker_unparseable}.` });
      load();
    } catch (err) {
      setToast({ ok: false, text: err.response?.data?.message || 'Увозот не успеа.' });
    } finally {
      setImporting(false);
    }
  };

  return (
    <TerminalShell>
      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.eyebrow}>Човечки ресурси</div>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>Најди странски работници</h1>
            {isAdmin && (
              <button type="button" className={styles.btnGhost} onClick={runImport} disabled={importing}>
                {importing ? 'Се увезува…' : 'Увези од последните 15 дена'}
              </button>
            )}
          </div>
          <p className={styles.lead}>
            Работници, групи и агенции од странство кои бараат работа во Северна Македонија, пријавени преку immigration.mk.
            Побарајте контакт и ќе Ви го испратиме на е-пошта. Секој оглас може да го преземе само една компанија.
          </p>
        </header>

        <div className={styles.filters}>
          <div className={styles.chips}>
            {TYPE_FILTERS.map((t) => (
              <button key={t.key || 'all'} type="button"
                      className={`${styles.chip} ${type === t.key ? styles.chipActive : ''}`}
                      onClick={() => setType(t.key)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className={styles.filterRight}>
            <select className={styles.select} value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Сектор">
              <option value="">Сите сектори</option>
              {sectorsInUse.map((s) => <option key={s} value={s}>{L('sectors', s)}</option>)}
            </select>
            <label className={styles.check}>
              <input type="checkbox" checked={hideTaken} onChange={(e) => setHideTaken(e.target.checked)} />
              Само достапни ({openCount})
            </label>
          </div>
        </div>

        {toast && (
          <div className={toast.ok ? styles.toastOk : styles.toastError} role="status">
            <span>{toast.text}</span>
            <button type="button" className={styles.toastClose} onClick={() => setToast(null)} aria-label="Затвори">✕</button>
          </div>
        )}

        {loading ? (
          <div className={styles.empty}>Се вчитува…</div>
        ) : loadError ? (
          <div className={styles.toastError}>{loadError}</div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}>
            {items.length === 0 ? 'Сè уште нема огласи. Новите пријави од immigration.mk се објавуваат автоматски.' : 'Нема огласи за избраните филтри.'}
          </div>
        ) : (
          <div className={styles.grid}>
            {visible.map((item) => (
              <Card key={item._id} item={item} L={L} isAdmin={isAdmin}
                    onOpen={() => setDetail(item)}
                    onRequest={() => setRequestFor(item)} />
            ))}
          </div>
        )}

        {detail && (
          <DetailModal item={detail} L={L} isAdmin={isAdmin}
                       onClose={() => setDetail(null)}
                       onRequest={() => setRequestFor(detail)}
                       onStatus={(st) => adminStatus(detail, st)} />
        )}

        {requestFor && (
          <RequestModal item={requestFor} L={L} email={currentUser?.email}
                        onClose={() => setRequestFor(null)}
                        onSubmit={submitRequest} />
        )}
      </div>
    </TerminalShell>
  );
}

function headline(item) {
  if (item.applicantType === 'agency') return `Агенција · ${item.country}`;
  if (item.applicantType === 'group') return `Група работници · ${item.country}`;
  return `Работник · ${item.country}`;
}

function StatusPill({ item }) {
  if (item.status === 'hidden') return <span className={`${styles.pill} ${styles.pillHidden}`}>Скриено</span>;
  if (item.takenByMe) return <span className={`${styles.pill} ${styles.pillMine}`}>Ваш контакт</span>;
  if (item.status === 'taken') return <span className={`${styles.pill} ${styles.pillTaken}`}>Преземено</span>;
  return <span className={`${styles.pill} ${styles.pillOpen}`}>Достапно</span>;
}

function Card({ item, L, isAdmin, onOpen, onRequest }) {
  const isOpen = item.status === 'open';
  return (
    <div className={`${styles.card} ${isOpen ? '' : styles.cardDone}`}
         role="button" tabIndex={0} onClick={onOpen}
         onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}>
      <div className={styles.cardHead}>
        <div className={styles.cardTitle}>{headline(item)}</div>
        <StatusPill item={item} />
      </div>
      <div className={styles.chipsRow}>
        {(item.sectors || []).slice(0, 4).map((s) => <span key={s} className={styles.tag}>{L('sectors', s)}</span>)}
      </div>
      <dl className={styles.facts}>
        <dt>Работници</dt><dd>{L('workersCount', item.workersCount)}</dd>
        <dt>Искуство</dt><dd>{L('experience', item.experience)}</dd>
        <dt>Англиски</dt><dd>{L('english', item.english)}</dd>
        <dt>Доаѓање</dt><dd>{L('availability', item.availability)}</dd>
      </dl>
      {item.skills && <p className={styles.skills}>{item.skills}</p>}
      <div className={styles.cardFoot}>
        <span className={styles.meta} title={fmt(item.postedAt)}>{timeAgo(item.postedAt)}</span>
        {isOpen && (
          <button type="button" className={styles.btnPrimary}
                  onClick={(e) => { e.stopPropagation(); onRequest(); }}>
            Побарај контакт
          </button>
        )}
        {isAdmin && item.contact?.email && <span className={styles.meta}>{item.contact.email}</span>}
      </div>
    </div>
  );
}

function Row({ k, v }) {
  if (!v) return null;
  return (<><dt>{k}</dt><dd>{v}</dd></>);
}

function DetailModal({ item, L, isAdmin, onClose, onRequest, onStatus }) {
  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Затвори">✕</button>
        <div className={styles.cardHead}>
          <h2 className={styles.modalTitle}>{headline(item)}</h2>
          <StatusPill item={item} />
        </div>
        <div className={styles.chipsRow}>
          {(item.sectors || []).map((s) => <span key={s} className={styles.tag}>{L('sectors', s)}</span>)}
        </div>
        <dl className={styles.factsWide}>
          <Row k="Тип" v={L('applicantType', item.applicantType)} />
          <Row k="Земја" v={item.country} />
          <Row k="Моментално" v={L('location', item.location)} />
          <Row k="Број на работници" v={L('workersCount', item.workersCount)} />
          <Row k="Искуство" v={L('experience', item.experience)} />
          <Row k="Возраст" v={L('ageRange', item.ageRange)} />
          <Row k="Англиски" v={L('english', item.english)} />
          <Row k="Други јазици" v={item.otherLanguages} />
          <Row k="Важечки пасош" v={L('passport', item.passport)} />
          <Row k="Доаѓање" v={L('availability', item.availability)} />
          <Row k="Пат и виза" v={L('travelCosts', item.travelCosts)} />
          <Row k="Сместување" v={L('accommodation', item.accommodation)} />
          <Row k="Очекувана плата" v={item.salary} />
          <Row k="Работел во странство" v={item.workedAbroad} />
          <Row k="Вештини" v={item.skills} />
          <Row k="Порака" v={item.message} />
          <Row k="Објавено" v={fmt(item.postedAt)} />
        </dl>

        {isAdmin && item.contact && (
          <div className={styles.adminBox}>
            <div className={styles.adminTitle}>Админ · контакт (не се прикажува на компаниите)</div>
            <dl className={styles.factsWide}>
              <Row k="Име" v={item.contact.name} />
              <Row k="Организација" v={item.contact.organization} />
              <Row k="Е-пошта" v={item.contact.email} />
              <Row k="WhatsApp" v={item.contact.whatsapp} />
              <Row k="Лиценца" v={item.contact.licenseNo} />
              <Row k="Веб" v={item.contact.website} />
              <Row k="Референца" v={item.ref} />
              <Row k="Преземено од" v={item.takenBy ? `${item.takenBy.companyName || item.takenBy.name || ''} <${item.takenBy.email}>` : ''} />
            </dl>
            <div className={styles.actions}>
              {item.status !== 'hidden' && <button type="button" className={styles.btnDanger} onClick={() => onStatus('hidden')}>Скриј</button>}
              {item.status !== 'open' && <button type="button" className={styles.btnGhost} onClick={() => onStatus('open')}>Отвори повторно</button>}
            </div>
          </div>
        )}

        <div className={styles.actions}>
          {item.takenByMe && <span className={styles.meta}>Контактот Ви е испратен на е-пошта.</span>}
          {item.status === 'open' && (
            <button type="button" className={styles.btnPrimary} onClick={onRequest}>Побарај контакт</button>
          )}
        </div>
      </div>
    </div>
  );
}

function RequestModal({ item, L, email, onClose, onSubmit }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await onSubmit(note); } finally { setBusy(false); }
  };
  return (
    <div className={styles.backdrop} onClick={busy ? undefined : onClose}>
      <div className={`${styles.modal} ${styles.modalSmall}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.modalTitle}>Побарај контакт</h2>
        <p className={styles.lead}>
          <strong>{headline(item)}</strong>. Контакт податоците ќе Ви бидат испратени на <strong>{email}</strong>.
          Потоа огласот ќе биде означен како преземен и другите компании нема да можат да го побараат.
        </p>
        <label className={styles.label} htmlFor="fw-note">Позиција / кратка порака (опционално)</label>
        <textarea id="fw-note" className={styles.textarea} maxLength={1000} value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="на пр. Бараме 5 заварувачи за Скопје, сместување обезбедено." />
        <p className={styles.help}>
          Пријавите се самостојно внесени од кандидатите и не се проверени од Nexa. Проверете ги документите пред вработување.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.btnGhost} onClick={onClose} disabled={busy}>Откажи</button>
          <button type="button" className={styles.btnPrimary} onClick={submit} disabled={busy}>
            {busy ? 'Се испраќа…' : 'Испрати ми го контактот'}
          </button>
        </div>
      </div>
    </div>
  );
}
