/**
 * Sign-up attribution + funnel stats.
 *
 * user.signup = {
 *   method: 'email' | 'google',          // set at account creation
 *   at: Date,
 *   source, medium, campaign,            // first touch, sent by the browser
 *   referrer, landingPage, firstSeenAt,
 * }
 * user.profileCompletedAt: Date          // first company-profile save
 */
const { ObjectId } = require('mongodb');

const ATTRIBUTION_WINDOW_MS = 24 * 60 * 60 * 1000;

// Martin's own test accounts. Platform admins are always excluded as well, and
// any user can be flagged with isTestAccount: true. Override via env
// TEST_ACCOUNT_EMAILS (comma-separated).
const DEFAULT_TEST_EMAILS = ['sohocoffeestation@gmail.com', 'terminalnexa@gmail.com'];

const clean = (v, max = 200) =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

async function saveSignupAttribution(db, userId, body = {}) {
  const fields = {
    'signup.source': clean(body.source, 80).toLowerCase() || 'direct',
    'signup.medium': clean(body.medium, 80).toLowerCase() || 'none',
    'signup.campaign': clean(body.campaign, 120),
    'signup.referrer': clean(body.referrer, 300),
    'signup.landingPage': clean(body.landingPage, 300),
  };
  const firstSeen = new Date(body.firstSeenAt);
  if (!isNaN(firstSeen.getTime())) fields['signup.firstSeenAt'] = firstSeen;

  const result = await db.collection('users').updateOne(
    {
      _id: new ObjectId(String(userId)),
      'signup.source': { $exists: false },
      createdAt: { $gte: new Date(Date.now() - ATTRIBUTION_WINDOW_MS) },
    },
    { $set: fields }
  );
  return result.modifiedCount === 1;
}

function testAccountEmails() {
  const env = process.env.TEST_ACCOUNT_EMAILS;
  const list = env ? env.split(',') : DEFAULT_TEST_EMAILS;
  return list.map(e => e.trim().toLowerCase()).filter(Boolean);
}

const isTestUser = (u, testEmails) =>
  u.role === 'admin' || u.isAdmin === true || u.isTestAccount === true ||
  testEmails.includes(String(u.email || '').toLowerCase());

// Monday (UTC) of the week a date falls in, as YYYY-MM-DD.
function weekStart(d) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}

/**
 * Weekly sign-ups by source and method, plus how many created a company profile.
 * Accounts from before tracking fall back to: method from googleId, source
 * 'unknown', profile from profileComplete.
 */
async function getSignupStats(db, { weeks = 12, excludeTest = true } = {}) {
  const since = new Date(Date.now() - weeks * 7 * 24 * 60 * 60 * 1000);
  const users = await db.collection('users')
    .find(
      { createdAt: { $gte: since }, role: { $ne: 'sub_seat' } },
      { projection: { email: 1, role: 1, isAdmin: 1, isTestAccount: 1, googleId: 1,
                      createdAt: 1, signup: 1, profileComplete: 1, profileCompletedAt: 1 } }
    )
    .toArray();

  const testEmails = testAccountEmails();
  const rows = new Map(); // week → row
  const totals = { signups: 0, profiles: 0, bySource: {}, byMethod: {} };
  let excluded = 0;

  for (const u of users) {
    if (excludeTest && isTestUser(u, testEmails)) { excluded++; continue; }
    const method = u.signup?.method || (u.googleId ? 'google' : 'email');
    const source = u.signup?.source || 'unknown';
    const profile = !!(u.profileCompletedAt || u.profileComplete);
    const wk = weekStart(new Date(u.createdAt));

    if (!rows.has(wk)) rows.set(wk, { week: wk, signups: 0, profiles: 0, bySource: {}, byMethod: {} });
    const r = rows.get(wk);
    for (const t of [r, totals]) {
      t.signups++;
      if (profile) t.profiles++;
      t.bySource[source] = (t.bySource[source] || 0) + 1;
      t.byMethod[method] = (t.byMethod[method] || 0) + 1;
    }
  }

  return {
    weeks: [...rows.values()].sort((a, b) => b.week.localeCompare(a.week)),
    totals,
    excludedTestAccounts: excluded,
    since: since.toISOString(),
  };
}

module.exports = { saveSignupAttribution, getSignupStats, weekStart };
