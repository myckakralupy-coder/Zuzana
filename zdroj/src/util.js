// Pomocné funkce: data, čas, české svátky, formátování.
export const uid = () => crypto.randomUUID();
export const nowISO = () => new Date().toISOString();
export const pad = (n) => String(n).padStart(2, '0');

export function startOfDay(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function addMinutes(d, n) { return new Date(new Date(d).getTime() + n * 60000); }
export function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
export function toDateInput(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function toTimeInput(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
export function fromInputs(dateStr, timeStr) {
  if (!dateStr) return null;
  const [y, m, dd] = dateStr.split('-').map(Number);
  const [hh, mm] = (timeStr || '').split(':').map(Number);
  return new Date(y, m - 1, dd, Number.isFinite(hh) ? hh : 8, Number.isFinite(mm) ? mm : 0);
}
export function atTime(d, h, m = 0) { const x = new Date(d); x.setHours(h, m, 0, 0); return x; }

// --- české státní svátky (pevné + Velký pátek a Velikonoční pondělí)
export function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const FIXED = ['1-1', '5-1', '5-8', '7-5', '7-6', '9-28', '10-28', '11-17', '12-24', '12-25', '12-26'];
export function isHoliday(d) {
  if (FIXED.includes(`${d.getMonth() + 1}-${d.getDate()}`)) return true;
  const e = easterSunday(d.getFullYear());
  return isSameDay(d, addDays(e, -2)) || isSameDay(d, addDays(e, 1));
}
export function isWorkday(d) { const w = d.getDay(); return w !== 0 && w !== 6 && !isHoliday(d); }
export function nextWorkday(d) { let x = addDays(startOfDay(d), 1); while (!isWorkday(x)) x = addDays(x, 1); return x; }

// --- formátování
const fLongDay = new Intl.DateTimeFormat('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
const fShortWd = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short' });
export const fmtLongDay = (d) => fLongDay.format(d);
export const fmtTime = (d) => `${d.getHours()}:${pad(d.getMinutes())}`;
export const fmtDate = (d) => `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
export const fmtShortDate = (d) => `${d.getDate()}. ${d.getMonth() + 1}.`;
export function fmtWhen(iso, withTime = true) {
  if (!iso) return '';
  const d = new Date(iso), today = startOfDay(), day = startOfDay(d);
  const diff = Math.round((day - today) / 86400000);
  const t = withTime && !(d.getHours() === 0 && d.getMinutes() === 0) ? ' ' + fmtTime(d) : '';
  if (diff === 0) return 'dnes' + t;
  if (diff === 1) return 'zítra' + t;
  if (diff === -1) return 'včera' + t;
  if (diff > 1 && diff < 7) return fShortWd.format(d) + t;
  return fmtShortDate(d) + (d.getFullYear() !== today.getFullYear() ? d.getFullYear() : '') + t;
}
export function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 10 ? 'Dobré ráno' : h < 17 ? 'Dobrý den' : 'Dobrý večer';
}
export function plural(n, one, few, many) { return n === 1 ? one : n >= 2 && n <= 4 ? few : many; }

// --- kód pacienta (stejný jako v Excelu)
export const PATIENT_RE = /^(MA|PR|PA)-\d{3}$/;
export const normCode = (s) => (s || '').trim().toUpperCase().replace(/\s+/g, '');
export const AREA = { MA: 'prs', PR: 'kolorektum', PA: 'pankreas' };
export const areaOf = (code) => AREA[(code || '').slice(0, 2)] || '';

export function debounce(fn, ms) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}
export function download(filename, text, mime = 'application/json') {
  const blob = new Blob([text], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove(); return ok;
  }
}
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const todayKey = (d = new Date()) => toDateInput(d);
export function shuffle(arr, seed) {
  const a = arr.slice(); let s = seed ?? Math.floor(Math.random() * 2 ** 31);
  for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) & 0x7fffffff; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
