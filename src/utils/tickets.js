// Shared ticket formatting.
import {C} from '../components/glass/tokens';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Parses the API's times ("July 10, 2025 2:34 pm", "2025-07-10 14:34:00").
 * Done by hand because Hermes can't parse the first form. Returns Date or null.
 */
export function parseTime(value) {
  const s = String(value || '').trim();

  let m = s.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4}),?(?: (?:at |@ )?(\d{1,2}):(\d{2})(?::\d{2})? ?([ap]m)?)?$/i);
  if (m) {
    const month = MONTHS.findIndex(x => x.toLowerCase() === m[1].toLowerCase());
    let hour = Number(m[4] || 0);
    if (m[6]) {
      hour = (hour % 12) + (m[6].toLowerCase() === 'pm' ? 12 : 0);
    }
    return month < 0 ? null : new Date(Number(m[3]), month, Number(m[2]), hour, Number(m[5] || 0));
  }

  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2})(?::\d{2})?)?$/);
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0));
  }

  // Nothing looser: "03/04/2026" could be read as the wrong date.
  const d = /^\d{4}-\d{2}-\d{2}T/.test(s) ? new Date(s) : null;
  return d && !isNaN(d.getTime()) ? d : null;
}

/** "Sat 14 Dec, 18:42"; text we can't parse is returned unchanged. */
export function formatTime(value, {weekday = true, year = false} = {}) {
  const d = parseTime(value);
  if (!d) {
    return String(value || '');
  }
  const pad = n => String(n).padStart(2, '0');
  return (
    (weekday ? `${DAYS[d.getDay()]} ` : '') +
    `${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ` ${d.getFullYear()}` : ''}` +
    (String(value).includes(':') ? `, ${pad(d.getHours())}:${pad(d.getMinutes())}` : '')
  );
}

export function decodeHtml(str) {
  return String(str || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}

/** "WV-7F3A…91C2" */
export function shortCode(code) {
  const s = String(code || '');
  return s.length > 14 ? `${s.slice(0, 7)}…${s.slice(-4)}` : s;
}

export function statusMeta(status) {
  const s = String(status || '').toLowerCase().trim();
  if (s === 'checked') {
    return {label: 'Checked In', color: C.success};
  }
  if (s === 'invalid') {
    return {label: 'Invalid', color: C.danger};
  }
  return {label: s || 'Not Checked', color: C.muted};
}

/**
 * 'ONLINE', 'PHYSICAL' or null when the API doesn't say (the UI then hides it).
 * TODO: `ticket_source` is an assumed field name; confirm it with the backend.
 */
export function ticketSource(ticket) {
  const s = String(ticket?.ticket_source || '').toLowerCase();
  if (s.includes('physical')) {
    return 'PHYSICAL';
  }
  return s.includes('online') ? 'ONLINE' : null;
}
