// Shared logic for the strategy session booking API (Cloudflare Pages Functions).
// Rules mirror Kevin's Google appointment schedule: 45 minute Google Meet calls,
// weekdays, Pacific time, starts every 45 minutes from 8:00am to 2:45pm, no 11:45am slot,
// bookable up to 28 days ahead.

export const RULES = {
  timeZone: 'America/Los_Angeles',
  durationMin: 45,
  // Start times (local, 24h) offered on each weekday.
  starts: ['08:00', '08:45', '09:30', '10:15', '11:00', '12:30', '13:15', '14:00', '14:45'],
  weekdays: [1, 2, 3, 4, 5], // Mon to Fri
  windowDays: 28,
  minLeadMin: 240, // a slot must start at least 4 hours from now
  calendarId: 'primary',
  title: 'Terrayn Strategy Session',
};

const KV_TOKEN_KEY = 'google_refresh_token';

// ---------- time zone helpers ----------
function tzOffsetMin(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return (asUtc - date.getTime()) / 60000;
}

// Local wall time in the rules' time zone to a UTC Date.
export function zonedToUtc(y, m, d, hh, mm, timeZone = RULES.timeZone) {
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm));
  const off1 = tzOffsetMin(guess, timeZone);
  const t1 = new Date(guess.getTime() - off1 * 60000);
  const off2 = tzOffsetMin(t1, timeZone);
  return off1 === off2 ? t1 : new Date(guess.getTime() - off2 * 60000);
}

function localDateParts(date, timeZone = RULES.timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short',
  }).formatToParts(date);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[p.weekday];
  return { y: +p.year, m: +p.month, d: +p.day, wd };
}

// All candidate slot start times (UTC) in the booking window, before checking the calendar.
export function candidateSlots(now = new Date()) {
  const out = [];
  const earliest = now.getTime() + RULES.minLeadMin * 60000;
  for (let i = 0; i <= RULES.windowDays; i++) {
    const day = new Date(now.getTime() + i * 86400000);
    const { y, m, d, wd } = localDateParts(day);
    if (!RULES.weekdays.includes(wd)) continue;
    for (const s of RULES.starts) {
      const [hh, mm] = s.split(':').map(Number);
      const start = zonedToUtc(y, m, d, hh, mm);
      if (start.getTime() >= earliest) out.push(start);
    }
  }
  // Dedupe (DST edge) and sort.
  return [...new Map(out.map((t) => [t.getTime(), t])).values()].sort((a, b) => a - b);
}

// ---------- Google ----------
export async function getRefreshToken(env) {
  if (env.GOOGLE_REFRESH_TOKEN) return env.GOOGLE_REFRESH_TOKEN;
  if (env.BOOKING) return env.BOOKING.get(KV_TOKEN_KEY);
  return null;
}

export async function saveRefreshToken(env, token) {
  if (!env.BOOKING) throw new Error('KV binding BOOKING is missing');
  await env.BOOKING.put(KV_TOKEN_KEY, token);
}

export async function googleAccessToken(env) {
  const refresh = await getRefreshToken(env);
  if (!refresh) throw new Error('Google Calendar is not connected yet');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refresh,
      grant_type: 'refresh_token',
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Google token refresh failed: ' + (j.error || r.status));
  return j.access_token;
}

export async function busyRanges(env, timeMin, timeMax) {
  const token = await googleAccessToken(env);
  const r = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString(),
      timeZone: RULES.timeZone, items: [{ id: RULES.calendarId }],
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Google free/busy failed: ' + (j.error?.message || r.status));
  const cal = j.calendars?.[RULES.calendarId] || Object.values(j.calendars || {})[0] || {};
  if (cal.errors?.length) throw new Error('Google free/busy error: ' + cal.errors[0].reason);
  return (cal.busy || []).map((b) => [new Date(b.start).getTime(), new Date(b.end).getTime()]);
}

export async function openSlots(env, now = new Date()) {
  const cands = candidateSlots(now);
  if (!cands.length) return [];
  const durMs = RULES.durationMin * 60000;
  const busy = await busyRanges(env, cands[0], new Date(cands[cands.length - 1].getTime() + durMs));
  return cands.filter((s) => {
    const a = s.getTime(), b = a + durMs;
    return !busy.some(([bs, be]) => a < be && b > bs);
  });
}

export async function createEvent(env, { start, name, email, company, website, phone, notes }) {
  const token = await googleAccessToken(env);
  const end = new Date(start.getTime() + RULES.durationMin * 60000);
  const lines = [
    `Booked on terrayn.com/strategy-session/`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    company ? `Company: ${company}` : null,
    website ? `Website: ${website}` : null,
    phone ? `Phone: ${phone}` : null,
    notes ? `` : null,
    notes ? `What they want to discuss:\n${notes}` : null,
    ``,
    `Agenda: Discuss opportunities, budget, and timeframe.`,
  ].filter((l) => l !== null);
  const body = {
    summary: `${RULES.title}: ${name}${company ? ` (${company})` : ''}`,
    description: lines.join('\n'),
    start: { dateTime: start.toISOString(), timeZone: RULES.timeZone },
    end: { dateTime: end.toISOString(), timeZone: RULES.timeZone },
    attendees: [{ email, displayName: name }],
    conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
    reminders: { useDefault: true },
    guestsCanInviteOthers: false,
  };
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(RULES.calendarId)}/events?conferenceDataVersion=1&sendUpdates=all`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Google event insert failed: ' + (j.error?.message || r.status));
  return { id: j.id, meetLink: j.hangoutLink || null, start: j.start?.dateTime, end: j.end?.dateTime };
}

// ---------- spam checks ----------
export async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return { ok: false, reason: 'turnstile-not-configured' };
  if (!token) return { ok: false, reason: 'missing-token' };
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, ...(ip ? { remoteip: ip } : {}) }),
  });
  const j = await r.json();
  return { ok: !!j.success, reason: (j['error-codes'] || []).join(',') };
}

const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|info|biz|xyz|top|site|online|link|ru|cn|me|ly|app)\b\/?)/i;
export const hasLink = (s) => LINK_RE.test(s || '');

export function cleanWebsite(raw) {
  if (!raw) return '';
  let s = String(raw).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
  s = s.split(/[\/?#\s]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) ? s : '';
}

// Simple per-IP limit using KV: max `limit` bookings per rolling hour bucket.
export async function rateLimited(env, ip, limit = 3) {
  if (!env.BOOKING || !ip) return false;
  const key = `rl:${ip}:${Math.floor(Date.now() / 3600000)}`;
  const n = parseInt((await env.BOOKING.get(key)) || '0', 10);
  if (n >= limit) return true;
  await env.BOOKING.put(key, String(n + 1), { expirationTtl: 7200 });
  return false;
}

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
