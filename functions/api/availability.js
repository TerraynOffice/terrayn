import { RULES, openSlots, json } from '../../booking/core.js';

// GET /api/availability -> open slot start times (UTC ISO) for the booking window.
export async function onRequestGet({ env }) {
  try {
    const slots = await openSlots(env);
    return json({
      timeZone: RULES.timeZone,
      durationMin: RULES.durationMin,
      slots: slots.map((s) => s.toISOString()),
    }, 200, { 'Cache-Control': 'public, max-age=60' });
  } catch (e) {
    console.log('availability error', e.message);
    return json({ error: 'unavailable' }, 503);
  }
}
