import {
  openSlots, createEvent, verifyTurnstile, hasLink, cleanWebsite, rateLimited, json,
} from '../../booking/core.js';

const EMAIL_RE = /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}$/i;
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

// POST /api/book  { start, name, email, company, website, phone, notes, turnstile, hp }
export async function onRequestPost({ request, env }) {
  const ip = request.headers.get('CF-Connecting-IP') || '';
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad-request' }, 400); }

  // Hidden honeypot field: real visitors never fill it. Pretend success so bots learn nothing.
  if (b.hp) return json({ ok: true });

  const human = await verifyTurnstile(env, b.turnstile, ip);
  if (!human.ok) return json({ error: 'verification', message: 'Please complete the verification and try again.' }, 400);

  const name = clip(b.name, 80);
  const email = clip(b.email, 120).toLowerCase();
  const company = clip(b.company, 100);
  const phone = clip(b.phone, 30).replace(/[^0-9+()\-.\s]/g, '');
  const notes = clip(b.notes, 800);
  const website = cleanWebsite(b.website);

  if (name.length < 2) return json({ error: 'name', message: 'Please enter your name.' }, 400);
  if (!EMAIL_RE.test(email)) return json({ error: 'email', message: 'Please enter a valid email address.' }, 400);
  if (hasLink(name) || hasLink(company) || hasLink(notes)) {
    return json({ error: 'links', message: 'Please remove links from the form. You can share them on the call.' }, 400);
  }

  const start = new Date(b.start);
  if (isNaN(start)) return json({ error: 'slot', message: 'Please pick a time.' }, 400);

  if (await rateLimited(env, ip)) {
    return json({ error: 'rate', message: 'Too many booking attempts. Please try again later.' }, 429);
  }

  try {
    const open = await openSlots(env);
    if (!open.some((s) => s.getTime() === start.getTime())) {
      return json({ error: 'taken', message: 'That time was just taken. Please pick another.' }, 409);
    }
    const ev = await createEvent(env, { start, name, email, company, website, phone, notes });
    return json({ ok: true, start: ev.start, end: ev.end, meetLink: ev.meetLink });
  } catch (e) {
    console.log('book error', e.message);
    return json({ error: 'server', message: 'We could not complete the booking. Please try again or use the backup link.' }, 502);
  }
}
