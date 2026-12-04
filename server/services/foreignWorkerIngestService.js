'use strict';

/**
 * foreignWorkerIngestService: turns an immigration.mk worker/agency registration
 * email into a published listing under „Најди странски работници".
 *
 * Entry points:
 *   - isForeignWorkerMail(mail) + ingestMail(): called by inquiryIngestService for
 *     every Resend inbound email, BEFORE the AI inquiry path, so worker
 *     registrations never land on the lawyers' inquiry board.
 *   - importFromSentLog(db, { days }): admin backfill. Reads the registrations
 *     immigration.mk already sent through Resend (they predate the inbound
 *     routing) from Resend's sent-email log.
 *
 * Parsing: newer emails carry a JSON block between NEXA-WORKER-JSON markers
 * (written by immigration.mk api/workers.ts). Older ones only have the
 * "Key: value" text rows, parsed via the English labels.
 */

const ForeignWorkersService = require('./foreignWorkersService');
const { FIELD_LABELS } = require('../constants/foreignWorkerEnums');

const JSON_START = '---NEXA-WORKER-JSON---';
const JSON_END = '---END-NEXA-WORKER-JSON---';
const SUBJECT_PREFIX = '[Workers]';
const SENDER_DOMAIN = 'immigration.mk';

/** True if this (Resend) email is an immigration.mk worker registration. */
function isForeignWorkerMail({ from, subject, kindHeader }) {
  const fromOk = String(from || '').toLowerCase().includes(SENDER_DOMAIN);
  const kindOk = String(kindHeader || '').toLowerCase() === 'foreign-worker'
    || String(subject || '').trim().startsWith(SUBJECT_PREFIX);
  return fromOk && kindOk;
}

function parseJsonBlock(text) {
  const t = String(text || '');
  const a = t.indexOf(JSON_START);
  const b = t.indexOf(JSON_END);
  if (a === -1 || b === -1 || b < a) return null;
  try {
    const obj = JSON.parse(t.slice(a + JSON_START.length, b).trim());
    return obj && typeof obj === 'object' ? obj : null;
  } catch {
    return null;
  }
}

// Text-row label → application field (matches buildAdminEmail rows in api/workers.ts).
const TEXT_FIELDS = {
  'Reference': 'ref',
  'Type': 'applicantType',
  'Contact person': 'name',
  'Organization': 'organization',
  'Licence no.': 'licenseNo',
  'Website': 'website',
  'Email': 'email',
  'WhatsApp': 'whatsapp',
  'Workers from': 'country',
  'Currently in': 'location',
  'Number of workers': 'workersCount',
  'Sectors': 'sectors',
  'Skills': 'skills',
  'Experience': 'experience',
  'Age': 'ageRange',
  'English': 'english',
  'Other languages': 'otherLanguages',
  'Valid passport': 'passport',
  'Can travel': 'availability',
  'Travel & visa costs': 'travelCosts',
  'Accommodation': 'accommodation',
  'Expected salary': 'salary',
  'Worked abroad': 'workedAbroad',
  'Message': 'message',
  'Source page': 'source',
  'Form language': 'locale',
  'Duplicate check': null,
};

const keyForEnLabel = (field, label) => {
  const map = FIELD_LABELS[field];
  if (!map) return label;
  const hit = Object.entries(map).find(([, v]) => v.en.toLowerCase() === String(label).trim().toLowerCase());
  return hit ? hit[0] : String(label).trim();
};

/** Parse the "Key: value" rows of an older registration email. */
function parseTextRows(text) {
  const body = String(text || '').split(/\n-{3} MK draft/)[0];
  const labels = Object.keys(TEXT_FIELDS).sort((x, y) => y.length - x.length);
  const out = {};
  let current = null;
  for (const line of body.split(/\r?\n/)) {
    const label = labels.find((l) => line.startsWith(`${l}: `));
    if (label) {
      current = TEXT_FIELDS[label];
      if (current) out[current] = line.slice(label.length + 2);
    } else if (current && line.trim()) {
      out[current] += `\n${line}`; // multi-line value (skills / message)
    }
  }
  if (!out.ref || !out.email) return null;
  for (const field of Object.keys(FIELD_LABELS)) {
    if (field === 'sectors' || out[field] == null) continue;
    out[field] = keyForEnLabel(field, out[field]);
  }
  out.sectors = String(out.sectors || '').split(',').map((x) => keyForEnLabel('sectors', x)).filter(Boolean);
  return out;
}

function parseApplication(text) {
  return parseJsonBlock(text) || parseTextRows(text);
}

/**
 * Create a listing from one email's text body.
 * @returns {Promise<'worker_posted'|'duplicate'|'worker_unparseable'|'failed'>}
 */
async function ingestText(db, { text, messageId, postedAt, origin }) {
  const app = parseApplication(text);
  if (!app) return 'worker_unparseable';
  try {
    await new ForeignWorkersService(db).createFromApplication(app, { messageId, postedAt, origin });
    return 'worker_posted';
  } catch (err) {
    if (err.code === 11000 || /duplicate key/i.test(err.message)) return 'duplicate';
    console.warn('[foreignWorkerIngest] create failed:', err.message);
    return 'failed';
  }
}

/** Inbound path (called from inquiryIngestService with an already-fetched email). */
function ingestMail(db, { messageId, bodyText, createdAt }) {
  return ingestText(db, {
    text: bodyText,
    messageId,
    postedAt: createdAt ? new Date(createdAt) : new Date(),
    origin: 'email_auto',
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Admin backfill: import "[Workers]" registrations sent through Resend in the last
 * `days` days. Idempotent (unique ref / messageId), so it is safe to run again.
 */
async function importFromSentLog(db, resend, { days = 15 } = {}) {
  const cutoff = Date.now() - days * 24 * 3600 * 1000;
  const counts = { scanned: 0, matched: 0, worker_posted: 0, duplicate: 0, worker_unparseable: 0, failed: 0 };
  let after;
  let done = false;

  for (let page = 0; page < 50 && !done; page += 1) {
    const res = await resend.emails.list({ limit: 100, ...(after ? { after } : {}) });
    if (res?.error) throw new Error(res.error.message || 'Resend list failed');
    const list = res?.data?.data || [];
    for (const item of list) {
      counts.scanned += 1;
      if (new Date(item.created_at).getTime() < cutoff) { done = true; break; }
      if (!String(item.subject || '').startsWith(SUBJECT_PREFIX)) continue;
      counts.matched += 1;
      try {
        await sleep(550); // stay under Resend's default 2 req/s
        const full = await resend.emails.get(item.id);
        const mail = full?.data || {};
        const outcome = await ingestText(db, {
          text: mail.text || '',
          messageId: `resend-sent:${item.id}`,
          postedAt: new Date(item.created_at),
          origin: 'import_sent_log',
        });
        counts[outcome] = (counts[outcome] || 0) + 1;
      } catch (e) {
        counts.failed += 1;
        console.warn('[foreignWorkerIngest] import item failed:', e.message);
      }
    }
    if (!res?.data?.has_more || list.length === 0) break;
    after = list[list.length - 1].id;
    await sleep(550);
  }
  return counts;
}

module.exports = {
  isForeignWorkerMail,
  ingestMail,
  importFromSentLog,
  // exported for tests
  parseApplication,
  parseJsonBlock,
  parseTextRows,
};
