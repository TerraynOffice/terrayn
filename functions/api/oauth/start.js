// GET /api/oauth/start?key=SETUP_KEY -> one-time Google consent for the booking calendar.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (!env.SETUP_KEY || url.searchParams.get('key') !== env.SETUP_KEY) return new Response('Not found', { status: 404 });
  const redirect = `${url.origin}/api/oauth/callback`;
  const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  auth.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirect,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    scope: [
      'openid', 'email',
      'https://www.googleapis.com/auth/calendar.freebusy',
      'https://www.googleapis.com/auth/calendar.events',
    ].join(' '),
    state: env.SETUP_KEY,
  }).toString();
  return Response.redirect(auth.toString(), 302);
}
