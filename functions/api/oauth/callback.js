import { saveRefreshToken, openSlots } from '../../../booking/core.js';

const page = (title, body, status = 200) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>${title}</title>
  <body style="font-family:system-ui;max-width:560px;margin:80px auto;padding:0 20px;line-height:1.5">
  <h1 style="font-size:24px">${title}</h1><p>${body}</p></body>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
);

// GET /api/oauth/callback -> exchanges the code and stores the refresh token in KV.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (!env.SETUP_KEY || url.searchParams.get('state') !== env.SETUP_KEY) return new Response('Not found', { status: 404 });
  const code = url.searchParams.get('code');
  if (!code) return page('Not connected', `Google returned: ${url.searchParams.get('error') || 'no code'}.`, 400);

  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${url.origin}/api/oauth/callback`, grant_type: 'authorization_code',
    }),
  });
  const j = await r.json();
  if (!r.ok || !j.refresh_token) return page('Not connected', `Token exchange failed (${j.error || 'no refresh token'}). Try the setup link again.`, 400);

  let who = 'your Google account';
  try { who = JSON.parse(atob(j.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || who; } catch {}
  if (env.CALENDAR_OWNER && who.toLowerCase() !== env.CALENDAR_OWNER.toLowerCase()) {
    return page('Wrong account', `You signed in as ${who}. Please use ${env.CALENDAR_OWNER}.`, 400);
  }
  await saveRefreshToken(env, j.refresh_token);
  let n = 0;
  try { n = (await openSlots(env)).length; } catch (e) { return page('Connected, but check failed', e.message, 500); }
  return page('Calendar connected', `Bookings on terrayn.com will now use ${who}. ${n} open times found in the next four weeks. You can close this tab.`);
}
