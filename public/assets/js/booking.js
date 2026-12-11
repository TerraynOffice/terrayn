// Terrayn strategy session booking widget. Talks to /api/availability and /api/book.
(function () {
  const root = document.getElementById('booking');
  if (!root) return;
  const SITEKEY = root.dataset.sitekey;
  const FALLBACK = root.dataset.fallback;
  const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const tzLabel = new Intl.DateTimeFormat('en-US', { timeZoneName: 'long' })
    .formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value || userTz;

  const fmtDayKey = (d) => d.toLocaleDateString('en-CA', { timeZone: userTz });
  const fmtWeekday = (d) => d.toLocaleDateString('en-US', { timeZone: userTz, weekday: 'short' });
  const fmtMonthDay = (d) => d.toLocaleDateString('en-US', { timeZone: userTz, month: 'short', day: 'numeric' });
  const fmtLong = (d) => d.toLocaleDateString('en-US', { timeZone: userTz, weekday: 'long', month: 'long', day: 'numeric' });
  const fmtTime = (d) => d.toLocaleTimeString('en-US', { timeZone: userTz, hour: 'numeric', minute: '2-digit' });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let days = new Map(); // dayKey -> [Date]
  let duration = 45;
  let pickedDay = null;
  let pickedSlot = null;
  let tsWidget = null;

  const fallbackLine = `<p class="booking-fallback">Having trouble? <a href="${FALLBACK}" rel="noopener" target="_blank">Book through our Google calendar</a> instead.</p>`;

  function track(event, extra) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...extra });
  }

  function loadTurnstile() {
    if (window.turnstile || document.getElementById('cf-turnstile-js')) return;
    const s = document.createElement('script');
    s.id = 'cf-turnstile-js';
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.defer = true;
    document.head.appendChild(s);
  }

  function whenTurnstile(cb, tries = 0) {
    if (window.turnstile) return cb();
    if (tries > 100) return;
    setTimeout(() => whenTurnstile(cb, tries + 1), 100);
  }

  // If the booking API is unavailable, fall back to the Google appointment calendar embed.
  function showEmbed() {
    const src = root.dataset.embed;
    root.classList.add('is-embed');
    root.innerHTML = src
      ? `<div class="cal-embed"><iframe src="${src}" title="Book a strategy session with Terrayn" loading="lazy"></iframe></div>${fallbackLine}`
      : `<p class="booking-status">The calendar could not load right now.</p>${fallbackLine}`;
  }

  async function load() {
    root.innerHTML = '<p class="booking-status">Loading available times</p>';
    try {
      const r = await fetch('/api/availability', { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('status ' + r.status);
      const j = await r.json();
      duration = j.durationMin || 45;
      days = new Map();
      for (const iso of j.slots) {
        const d = new Date(iso);
        const k = fmtDayKey(d);
        if (!days.has(k)) days.set(k, []);
        days.get(k).push(d);
      }
      if (!days.size) {
        root.innerHTML = `<p class="booking-status">No open times in the next four weeks.</p>${fallbackLine}`;
        return;
      }
      pickedDay = pickedDay && days.has(pickedDay) ? pickedDay : days.keys().next().value;
      renderPicker();
      loadTurnstile();
    } catch (e) {
      showEmbed();
    }
  }

  function renderPicker() {
    const dayBtns = [...days.entries()].map(([k, slots]) => {
      const d = slots[0];
      return `<button type="button" class="bk-day${k === pickedDay ? ' is-active' : ''}" data-day="${k}" aria-pressed="${k === pickedDay}">
        <span class="bk-dow">${fmtWeekday(d)}</span><span class="bk-date">${fmtMonthDay(d)}</span><span class="bk-count">${slots.length} ${slots.length === 1 ? 'time' : 'times'}</span></button>`;
    }).join('');
    const slots = days.get(pickedDay) || [];
    const slotBtns = slots.map((d) =>
      `<button type="button" class="bk-slot" data-iso="${d.toISOString()}">${fmtTime(d)}</button>`).join('');
    root.innerHTML = `
      <div class="bk-head">
        <div><p class="bk-kicker">${duration} minute strategy session on Google Meet</p>
        <p class="bk-tz">Times shown in ${esc(tzLabel)}</p></div>
      </div>
      <div class="bk-grid">
        <div class="bk-days" role="group" aria-label="Choose a day">${dayBtns}</div>
        <div class="bk-slots-wrap">
          <h3 class="bk-day-title">${fmtLong(slots[0])}</h3>
          <div class="bk-slots" role="group" aria-label="Choose a time">${slotBtns}</div>
        </div>
      </div>${fallbackLine}`;
    root.querySelectorAll('.bk-day').forEach((b) => b.addEventListener('click', () => {
      pickedDay = b.dataset.day; renderPicker();
      root.querySelector('.bk-slots-wrap')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }));
    root.querySelectorAll('.bk-slot').forEach((b) => b.addEventListener('click', () => {
      pickedSlot = new Date(b.dataset.iso); renderForm();
    }));
    const active = root.querySelector('.bk-day.is-active');
    if (active) active.parentElement.scrollLeft = active.offsetLeft - 8;
  }

  function renderForm(error) {
    const end = new Date(pickedSlot.getTime() + duration * 60000);
    root.innerHTML = `
      <div class="bk-picked">
        <div><p class="bk-kicker">Your session</p>
        <p class="bk-when">${fmtLong(pickedSlot)}, ${fmtTime(pickedSlot)} to ${fmtTime(end)}</p>
        <p class="bk-tz">${esc(tzLabel)} · Google Meet</p></div>
        <button type="button" class="bk-change">Change time</button>
      </div>
      <form class="bk-form" novalidate>
        <div class="bk-row">
          <label>Name<input name="name" autocomplete="name" required maxlength="80"></label>
          <label>Email<input name="email" type="email" autocomplete="email" required maxlength="120"></label>
        </div>
        <div class="bk-row">
          <label>Company<input name="company" autocomplete="organization" maxlength="100"></label>
          <label>Website<input name="website" autocomplete="url" placeholder="yourbusiness.com" maxlength="120"></label>
        </div>
        <label><span>Phone <span class="bk-opt">(optional)</span></span><input name="phone" type="tel" autocomplete="tel" maxlength="30"></label>
        <label><span>What would you like to discuss? <span class="bk-opt">(optional)</span></span><textarea name="notes" rows="3" maxlength="800"></textarea></label>
        <label class="bk-hp" aria-hidden="true">Leave this empty<input name="hp" tabindex="-1" autocomplete="off"></label>
        <div class="bk-ts"></div>
        <p class="bk-error" role="alert">${error ? esc(error) : ''}</p>
        <p class="cta-actions"><button type="submit" class="btn btn-primary bk-submit">Book My Session</button></p>
      </form>${fallbackLine}`;
    root.querySelector('.bk-change').addEventListener('click', () => { pickedSlot = null; load(); });
    const form = root.querySelector('form');
    const tsBox = root.querySelector('.bk-ts');
    whenTurnstile(() => {
      tsWidget = window.turnstile.render(tsBox, { sitekey: SITEKEY, theme: 'light', appearance: 'interaction-only' });
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(form); });
    root.querySelector('input[name="name"]').focus({ preventScroll: true });
  }

  async function submit(form) {
    const err = form.querySelector('.bk-error');
    const btn = form.querySelector('.bk-submit');
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.name || data.name.trim().length < 2) { err.textContent = 'Please enter your name.'; return; }
    if (!/^\S+@\S+\.\S+$/.test(data.email || '')) { err.textContent = 'Please enter a valid email address.'; return; }
    const token = window.turnstile && tsWidget !== null ? window.turnstile.getResponse(tsWidget) : '';
    if (!token) { err.textContent = 'Please wait a moment for the verification to finish, then try again.'; return; }
    err.textContent = '';
    btn.disabled = true; btn.textContent = 'Booking';
    try {
      const r = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, start: pickedSlot.toISOString(), turnstile: token }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        track('booking_complete', { booking_type: 'strategy_session' });
        renderDone(data.email, j.meetLink);
        return;
      }
      if (j.error === 'taken') { pickedSlot = null; await load(); root.insertAdjacentHTML('afterbegin', `<p class="bk-error" role="alert">${esc(j.message)}</p>`); return; }
      btn.disabled = false; btn.textContent = 'Book My Session';
      err.textContent = j.message || 'Something went wrong. Please try again.';
      if (window.turnstile && tsWidget !== null) window.turnstile.reset(tsWidget);
    } catch {
      btn.disabled = false; btn.textContent = 'Book My Session';
      err.textContent = 'Network error. Please try again.';
    }
  }

  function renderDone(email, meet) {
    const end = new Date(pickedSlot.getTime() + duration * 60000);
    root.innerHTML = `
      <div class="bk-done">
        <p class="bk-kicker">You're booked</p>
        <h3>${fmtLong(pickedSlot)}, ${fmtTime(pickedSlot)} to ${fmtTime(end)}</h3>
        <p>A calendar invite with the Google Meet link is on its way to <strong>${esc(email)}</strong>. Kevin Haller will run the call.</p>
        ${meet ? `<p><a href="${esc(meet)}" rel="noopener" target="_blank">Google Meet link</a></p>` : ''}
      </div>`;
    root.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  load();
})();
