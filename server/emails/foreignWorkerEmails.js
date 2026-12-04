'use strict';

/**
 * Emails for „Најди странски работници":
 *  - contactReleased → the company that requested the contact (MK)
 *  - adminContactReleased → info / admin copy of the hand-off
 */

const { FIELD_LABELS } = require('../constants/foreignWorkerEnums');

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const mk = (field, key) => FIELD_LABELS[field]?.[key]?.mk || key || '';
const APP_URL = () => process.env.CLIENT_URL || process.env.APP_URL || 'https://nexa.mk';
const GUIDE_URL = 'https://www.immigration.mk/mk/rabotna-dozvola/vrabotuvanje';

const wrap = (title, body) => `<!DOCTYPE html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#0B1220;line-height:1.55;max-width:600px;margin:0 auto;padding:24px;">
  <h2 style="margin:0 0 16px;font-size:20px;">${title}</h2>
  ${body}
  <p style="margin-top:32px;font-size:12px;color:#94a3b8;">Nexa Terminal · nexa.mk</p>
</body></html>`;

const rowsTable = (rows) => `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:12px 0">
  ${rows.filter(([, v]) => v).map(([k, v], i) => `<tr${i % 2 ? ' style="background:#f8fafc"' : ''}><td style="padding:7px 10px;font-weight:600;color:#475569;width:190px;vertical-align:top">${esc(k)}</td><td style="padding:7px 10px;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}
</table>`;

function title(l) {
  const who = l.applicantType === 'agency' ? 'Агенција' : l.applicantType === 'group' ? 'Група работници' : 'Работник';
  return `${who} од ${l.country} — ${(l.sectors || []).map((x) => mk('sectors', x)).join(', ')}`;
}

function contactRows(l) {
  const c = l.contact || {};
  return [
    ['Контакт лице', c.name],
    ['Организација', c.organization],
    ['Е-пошта', c.email],
    ['WhatsApp', c.whatsapp],
    ['Број на лиценца', c.licenseNo],
    ['Веб-страница', c.website],
  ];
}

function profileRows(l) {
  return [
    ['Референца', l.ref],
    ['Тип', mk('applicantType', l.applicantType)],
    ['Земја', l.country],
    ['Моментално', mk('location', l.location)],
    ['Број на работници', mk('workersCount', l.workersCount)],
    ['Сектори', (l.sectors || []).map((x) => mk('sectors', x)).join(', ')],
    ['Вештини', l.skills],
    ['Искуство', mk('experience', l.experience)],
    ['Возраст', mk('ageRange', l.ageRange)],
    ['Англиски', mk('english', l.english)],
    ['Други јазици', l.otherLanguages],
    ['Пасош', mk('passport', l.passport)],
    ['Достапност', mk('availability', l.availability)],
    ['Пат и виза', mk('travelCosts', l.travelCosts)],
    ['Сместување', mk('accommodation', l.accommodation)],
    ['Очекувана плата', l.salary],
  ];
}

/** To the company that requested the contact. */
function contactReleased(listing, user) {
  const name = user?.fullName || user?.username || '';
  const isAgency = listing.applicantType === 'agency';
  return {
    subject: `Контакт: ${title(listing)} (${listing.ref})`,
    html: wrap(`Здраво ${esc(name)},`, `
      <p>Ги побаравте контакт податоците за огласот <strong>${esc(title(listing))}</strong> во Nexa Terminal. Огласот сега е означен како <strong>преземен</strong> и другите компании повеќе не можат да го побараат.</p>
      <h3 style="margin:22px 0 4px;font-size:16px">Контакт</h3>
      ${rowsTable(contactRows(listing))}
      <h3 style="margin:22px 0 4px;font-size:16px">Профил</h3>
      ${rowsTable(profileRows(listing))}
      <h3 style="margin:22px 0 4px;font-size:16px">Пред да продолжите</h3>
      <ul style="font-size:14px;padding-left:18px">
        <li>Пријавата е самостојно внесена од кандидатот и <strong>не е проверена</strong> од Nexa. Проверете ги идентитетот, документите и искуството пред да склучите договор.</li>
        ${isAgency ? '<li>Агенција: побарајте ја лиценцата и проверете ја кај надлежниот орган во нивната земја.</li>' : ''}
        <li>Никогаш не плаќајте однапред на посредници без писмен договор.</li>
        <li>Работната дозвола ја поднесува работодавачот до АВРМ — <a href="${GUIDE_URL}">водич за постапката</a>.</li>
      </ul>
      <p style="font-size:13px;color:#64748b">Податоците се споделени само со Вас, за цел на вработување. Не ги проследувајте на трети лица.</p>
      <p><a href="${APP_URL()}/terminal/stranski-rabotnici" style="display:inline-block;padding:10px 18px;background:#0B1220;color:#fff;border-radius:6px;text-decoration:none;">Кон сите огласи</a></p>
    `),
  };
}

/** Admin copy of the hand-off. */
function adminContactReleased(listing, user) {
  return {
    subject: `[Странски работници] Контакт испратен — ${listing.ref} → ${user?.companyInfo?.companyName || user?.email || ''}`,
    html: wrap('Контакт испратен до компанија', `
      <p>Огласот <strong>${esc(title(listing))}</strong> е преземен.</p>
      ${rowsTable([
        ['Компанија', user?.companyInfo?.companyName],
        ['Корисник', user?.fullName || user?.username],
        ['Е-пошта', user?.email],
        ['Порака', listing.takenBy?.note],
      ])}
      <h3 style="font-size:15px">Кандидат</h3>
      ${rowsTable(contactRows(listing))}
    `),
  };
}

module.exports = { contactReleased, adminContactReleased, title };
