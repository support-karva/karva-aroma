/* Open / closed — always computed in Little Elm's own time zone,
   never from the visitor's clock. Same hours Tuesday to Sunday; closed Mondays. */
const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
});
const dayFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long'
});

export const SERVICES = [
  { name: 'Lunch', open: 11 * 60, close: 15 * 60 },
  { name: 'Dinner', open: 17 * 60, close: 22 * 60 }
];

export const CLOSED_DAYS = ['Monday'];
export const OPENING = '2026-12-18';                       // grand opening; closed before this day
const SPECIAL = { '2026-12-18': ['Dinner'] };              // opening day: dinner only, 5 to 10 pm
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function chicagoMinutes(date = new Date()) {
  const p = {};
  for (const part of fmt.formatToParts(date)) p[part.type] = part.value;
  return (parseInt(p.hour, 10) % 24) * 60 + parseInt(p.minute, 10);
}

/** Today's date in Little Elm as YYYY-MM-DD, plus the weekday name. */
export function chicagoToday(date = new Date()) {
  const p = {};
  for (const part of dayFmt.formatToParts(date)) p[part.type] = part.value;
  return { iso: `${p.year}-${p.month}-${p.day}`, weekday: p.weekday };
}

export const clock = (mins) => {
  const h = Math.floor(mins / 60) % 24, m = mins % 60, h12 = h % 12 || 12, ap = h < 12 ? 'am' : 'pm';
  return m ? `${h12}:${String(m).padStart(2, '0')} ${ap}` : `${h12} ${ap}`;
};

const isoAdd = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const isoWeekday = (iso) => { const [y, m, d] = iso.split('-').map(Number); return WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; };
/** the services served on a date (YYYY-MM-DD); empty when we are closed that day */
export function servicesOn(iso) {
  if (iso < OPENING || CLOSED_DAYS.includes(isoWeekday(iso))) return [];
  const only = SPECIAL[iso];
  return only ? SERVICES.filter((s) => only.includes(s.name)) : SERVICES;
}

export function serviceState(date = new Date()) {
  const t = chicagoMinutes(date), today = chicagoToday(date).iso;
  for (let k = 0; k < 60; k++) {
    const iso = isoAdd(today, k);
    for (const s of servicesOn(iso)) {
      if (k === 0 && t >= s.open && t < s.close) return { open: true, until: s.close, service: s.name, now: t };
      if (k === 0 && t >= s.open) continue;
      const wd = isoWeekday(iso);
      const [, mo, dd] = iso.split('-').map(Number);
      const md = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, mo - 1, dd)));
      const day = k === 0 ? '' : k === 1 ? 'tomorrow' : k < 7 ? wd : `${wd}, ${md}`;
      const short = k === 0 ? '' : k === 1 ? 'tmrw' : k < 7 ? wd.slice(0, 3) : md;
      return { open: false, opens: s.open, day, short, tomorrow: k === 1, service: s.name, now: t };
    }
  }
  return { open: false, opens: SERVICES[0].open, day: '', short: '', tomorrow: false, service: SERVICES[0].name, now: t };
}

export function initStatus() {
  const nodes = document.querySelectorAll('[data-status]');
  const longs = document.querySelectorAll('[data-status-long]');
  const lives = document.querySelectorAll('[data-status-live]');
  const days = document.querySelectorAll('[data-today]');
  const update = () => {
    const st = serviceState();
    const label = st.open
      ? `Open now, ${st.service.toLowerCase()} until ${clock(st.until)}, Little Elm time`
      : `Closed now, opens ${st.day ? st.day + ' at ' : 'at '}${clock(st.opens)}, Little Elm time`;
    for (const el of nodes) {
      el.classList.toggle('is-open', st.open);
      const t = el.querySelector('[data-status-text]');
      if (t) t.textContent = st.open ? 'Open now' : `Opens ${st.short && st.short !== 'tmrw' ? st.short + ' ' : ''}${clock(st.opens)}`;
      el.setAttribute('aria-label', label);
      el.setAttribute('role', 'status');
    }
    for (const el of longs) {
      el.classList.toggle('is-open', st.open);
      const t = el.querySelector('[data-status-text]');
      if (t) t.textContent = st.open
        ? `Open now · ${st.service} until ${clock(st.until)}`
        : `Closed · Opens ${st.day ? st.day + ' ' : ''}${clock(st.opens)}`;
    }
    for (const el of lives) {
      el.textContent = st.open
        ? `Open now. ${st.service} until ${clock(st.until)}.`
        : `It is ${clock(st.now)} in Little Elm. ${st.service} starts at ${clock(st.opens)}${st.day ? ' ' + st.day : ''}.`;
    }
    const wd = chicagoToday().weekday;
    for (const el of days) el.textContent = wd;
  };
  update();
  setInterval(update, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}
