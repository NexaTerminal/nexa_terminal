/**
 * First-touch attribution: remembers where a visitor FIRST came from (UTM tags,
 * ad click ids or referrer) so it can be stored on the account at sign-up.
 * Captured once per browser; never overwritten.
 */
import ApiService from '../services/api';

const KEY = 'nexa_first_touch';

const SOCIAL = {
  facebook: ['facebook.', 'fb.com', 'fb.me', 'm.facebook', 'l.facebook'],
  instagram: ['instagram.'],
  linkedin: ['linkedin.', 'lnkd.in'],
  twitter: ['twitter.', 't.co', 'x.com'],
  youtube: ['youtube.', 'youtu.be'],
  tiktok: ['tiktok.'],
};
const SEARCH = { google: ['google.'], bing: ['bing.'], duckduckgo: ['duckduckgo.'], yahoo: ['yahoo.'] };

const match = (host, table) =>
  Object.keys(table).find(name => table[name].some(p => host.includes(p)));

export function classifySource(search, referrer, ownHost) {
  const p = new URLSearchParams(search || '');
  const utmSource = (p.get('utm_source') || '').toLowerCase();
  const utmMedium = (p.get('utm_medium') || '').toLowerCase();
  const campaign = p.get('utm_campaign') || '';
  if (utmSource) return { source: utmSource, medium: utmMedium || 'none', campaign };
  if (p.get('gclid')) return { source: 'google', medium: 'cpc', campaign };
  if (p.get('fbclid')) return { source: 'facebook', medium: 'social', campaign };
  if (p.get('li_fat_id')) return { source: 'linkedin', medium: 'social', campaign };

  let host = '';
  try { host = referrer ? new URL(referrer).hostname.toLowerCase() : ''; } catch (_) { /* bad referrer */ }
  const bare = (h) => String(h || '').replace(/^www\./, '');
  if (!host || bare(host) === bare(ownHost)) return { source: 'direct', medium: 'none', campaign };
  const social = match(host, SOCIAL);
  if (social) return { source: social, medium: 'social', campaign };
  const search2 = match(host, SEARCH);
  if (search2) return { source: search2, medium: 'organic', campaign };
  return { source: host.replace(/^www\./, ''), medium: 'referral', campaign };
}

export function captureFirstTouch() {
  try {
    if (typeof window === 'undefined' || localStorage.getItem(KEY)) return;
    // The OAuth return page's referrer is Google's sign-in, not a real source.
    if (window.location.pathname.startsWith('/auth/callback')) return;
    const { source, medium, campaign } = classifySource(
      window.location.search, document.referrer, window.location.hostname
    );
    localStorage.setItem(KEY, JSON.stringify({
      source, medium, campaign,
      referrer: document.referrer || '',
      landingPage: window.location.pathname + window.location.search,
      firstSeenAt: new Date().toISOString(),
    }));
  } catch (_) { /* storage blocked — attribution is best-effort */ }
}

export function getFirstTouch() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; }
}

/** Send the first touch to the server right after a new account is created. */
export async function sendSignupAttribution() {
  try {
    const ft = getFirstTouch() || { source: 'direct', medium: 'none' };
    await ApiService.request('/auth/signup-attribution', {
      method: 'POST',
      body: JSON.stringify(ft),
    });
    return ft;
  } catch (_) {
    return null; // never block sign-up on analytics
  }
}
