// Kalendář, pacienti a plán upozornění: výpočty nad daty v trezoru (bez vzhledu).
// Položky: note (zápisník), event (termín v kalendáři), patient (ručně přidaný kód), log (kontakt), excel (snímek z Excelu).
import * as store from './store.js';
import { startOfDay, addDays, atTime, isWorkday, toDateInput, PATIENT_RE } from './util.js';

// --- druhy termínů (barvy podle klíče: třída c-<klíč>)
export const EVENT_CATS = [
  ['vys', 'Vyšetření'], ['mdt', 'Onkoboard'], ['op', 'Operace'], ['kon', 'Kontrola'], ['lecba', 'Léčba'], ['jine', 'Jiné'],
];
export const CAT_LABEL = {
  ...Object.fromEntries(EVENT_CATS), krok: 'Další krok (Excel)', ukol: 'Úkol / upomínka', osobni: 'Osobní',
};
export const TITLE_HINTS = {
  vys: ['CT', 'MR', 'PET/CT', 'Mamografie', 'Sono', 'Biopsie', 'Kolonoskopie', 'EUS', 'Scintigrafie', 'Odběry'],
  mdt: ['Onkoboard'],
  op: ['Operace', 'Předoperační vyšetření', 'Anesteziologie'],
  kon: ['Kontrola', 'Konzultace chirurg', 'Konzultace onkolog', 'Sdělení výsledků'],
  lecba: ['Chemoterapie', 'Radioterapie', 'Hormonální léčba', 'Zavedení portu'],
  jine: [],
  osobni: ['Lékař', 'Úřad', 'Narozeniny', 'Schůzka'],
};
export const PROGRAMS = { MA: 'Mamologie', PR: 'Proktologie', PA: 'Pankreas' };
export const programOf = (code) => PROGRAMS[(code || '').slice(0, 2)] || '';

// --- upozornění u termínu (minuty předem; celodenní termín se počítá od 8:00)
export const REMIND_BEFORE = [['', 'Bez upozornění'], ['0', 'V čase termínu'], ['15', '15 minut předem'], ['60', 'Hodinu předem'], ['120', '2 hodiny předem'], ['1440', 'Den předem']];
export function eventRemindAt(startISO, allDay, before) {
  if (before == null || before === '') return null;
  const s = new Date(startISO);
  const base = allDay ? atTime(s, 8) : s;
  return new Date(base.getTime() - Number(before) * 60000).toISOString();
}

// --- opakování úkolů a upomínek (po odškrtnutí se posune na další termín)
export const REPEATS = [['', 'Neopakovat'], ['den', 'Každý den'], ['pracden', 'Každý pracovní den'], ['tyden', 'Každý týden'], ['mesic', 'Každý měsíc']];
export const REPEAT_LABEL = Object.fromEntries(REPEATS);
function addMonthsKeep(d, n) {
  const x = new Date(d), day = x.getDate();
  x.setDate(1); x.setMonth(x.getMonth() + n);
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(day, last));
  return x;
}
function stepRepeat(d, rep) {
  if (rep === 'den') return addDays(d, 1);
  if (rep === 'tyden') return addDays(d, 7);
  if (rep === 'mesic') return addMonthsKeep(d, 1);
  if (rep === 'pracden') { let x = addDays(d, 1); while (!isWorkday(x)) x = addDays(x, 1); return x; }
  return null;
}
/** Další výskyt po dnešku (nejbližší budoucí), čas zůstává stejný. */
export function nextOccurrence(iso, rep, after = new Date()) {
  let d = new Date(iso), guard = 0;
  do { d = stepRepeat(d, rep); } while (d && d <= after && guard++ < 2000);
  return d;
}

// --- nastavení upozornění: kdy smí chodit a jaká
export const NOTIFY_DEFAULTS = {
  from: '07:00', to: '20:00', workdaysOnly: true, silent: false, endOfDay: '15:00',
  types: { prace: true, terminy: true, osobni: true, ranni: true, lhuty: true, onkoboard: true, priprava: true, konec: true },
};
export const NOTIFY_TYPES = [
  ['prace', 'Pracovní upomínky a úkoly', 'Ze zápisníku, i u pacientů.'],
  ['terminy', 'Termíny pacientů z kalendáře', 'Vyšetření, onkoboard, operace… když u termínu nastavíš upozornění.'],
  ['osobni', 'Osobní úkoly, poznámky a termíny', 'Chodí i o víkendu.'],
  ['ranni', 'Ranní přehled', 'Ve všední den na začátku povolených hodin: kolik termínů, úkolů a lhůt tě dnes čeká.'],
  ['lhuty', 'Hlídač lhůt', 'Půl hodiny po ranním přehledu: 1. kontakt, vyšetření a onkoboard – 3 dny předem a poslední den.'],
  ['onkoboard', 'Den před onkoboardem', 'Hodinu po ranním přehledu: kdo jde zítra na onkoboard a u koho zkontrolovat podklady.'],
  ['priprava', 'Příprava před vyšetřením', 'Dvě hodiny po ranním přehledu, den před vyšetřením: připomenout pacientům termín a přípravu.'],
  ['konec', 'Konec dne', 'Ve všední den v nastavený čas: uzavřít den za pár minut.'],
];
export function notifyCfg() {
  const n = (store.single('settings') || {}).notify || {};
  return { ...NOTIFY_DEFAULTS, ...n, types: { ...NOTIFY_DEFAULTS.types, ...(n.types || {}) } };
}
export const notifyKind = (o) => (o.type === 'alert' ? (o.kind === 'mdt' ? 'onkoboard' : o.kind) : o.personal ? 'osobni' : o.type === 'event' ? 'terminy' : 'prace');
const hm = (s) => { const [h, m] = String(s || '').split(':').map(Number); return [Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0]; };
/** Posune čas do povolených hodin (a u pracovních do pracovního dne). Nikdy neposouvá dozadu. */
export function shiftIntoWindow(d, cfg, workOnly) {
  const [fh, fm] = hm(cfg.from), [th, tm] = hm(cfg.to);
  const fromM = fh * 60 + fm, toM = th * 60 + tm;
  let x = new Date(d);
  if (fromM < toM) {
    const m = x.getHours() * 60 + x.getMinutes();
    if (m < fromM) x = atTime(x, fh, fm);
    else if (m > toM) x = atTime(addDays(x, 1), fh, fm);
  }
  if (workOnly) { let g = 0; while (!isWorkday(x) && g++ < 15) x = atTime(addDays(x, 1), fh, fm); }
  return x;
}
/** Kdy opravdu přijde upozornění (ISO), nebo null (bez upomínky / hotovo / druh vypnutý). */
export function notifyAt(o, cfg = notifyCfg()) {
  if (!o || !o.remindAt || o.done) return null;
  if (!cfg.types[notifyKind(o)]) return null;
  return shiftIntoWindow(new Date(o.remindAt), cfg, cfg.workdaysOnly && !o.personal).toISOString();
}
export function buildPlan(cfg = notifyCfg()) {
  const plan = {};
  for (const o of [...store.all('note'), ...store.all('event'), ...store.all('alert')]) { const at = notifyAt(o, cfg); if (at) plan[o.id] = at; }
  return plan;
}
/** Text upozornění (stejný v aplikaci i v service workeru). */
export function notifyText(o) {
  if (o.type === 'alert') return o.title;
  const pad = (n) => String(n).padStart(2, '0');
  let t = (o.title || o.text || 'Upomínka').split('\n')[0].slice(0, 110);
  if (o.type === 'event') { const s = new Date(o.start); t = (o.allDay ? 'Dnes: ' : `${s.getHours()}:${pad(s.getMinutes())} `) + t + (o.place ? ' · ' + o.place : ''); }
  return t + (o.patient ? ` (${o.patient})` : '');
}

// --- položky kalendáře
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const isMidnight = (d) => d.getHours() === 0 && d.getMinutes() === 0;
const excelOpen = (p) => p.open && !['Uzavřený', 'Pozastavený'].includes(p.stav);

/**
 * Položky kalendáře v rozsahu [from, to).
 * opts.types: { terminy, ukoly, osobni } (výchozí vše), opts.code: jen jeden pacient.
 */
export function collectItems(from, to, opts = {}) {
  const types = { terminy: true, ukoly: true, osobni: true, ...(opts.types || {}) };
  const code = opts.code || '';
  const a = from.getTime(), b = to.getTime();
  const inRange = (d) => d && !isNaN(d) && d.getTime() >= a && d.getTime() < b;
  const out = [];
  const seen = new Set();
  for (const e of store.all('event')) {
    const d = new Date(e.start);
    if (!inRange(d)) continue;
    if (e.personal ? !types.osobni : !types.terminy) continue;
    if (code && e.patient !== code) continue;
    out.push({ key: e.id, at: d, allDay: !!e.allDay, cat: e.personal ? 'osobni' : (e.cat || 'jine'), title: e.title || 'Termín', sub: e.place || '',
      code: e.patient || '', personal: !!e.personal, done: !!e.done, remind: !!e.remindAt, source: 'event', ref: e });
    if (e.patient) seen.add(`${e.patient}|${toDateInput(d)}|${fold(e.title)}`);
  }
  for (const n of store.all('note')) {
    if (!n.remindAt) continue;
    const d = new Date(n.remindAt);
    if (!inRange(d)) continue;
    if (n.personal ? !types.osobni : !types.ukoly) continue;
    if (code && n.patient !== code) continue;
    out.push({ key: n.id, at: d, allDay: false, cat: n.personal ? 'osobni' : 'ukol', title: n.title || (n.text || '').split('\n')[0] || 'Bez názvu',
      sub: n.kind || '', code: n.patient || '', personal: !!n.personal, done: !!n.done, remind: true, source: 'note', ref: n });
  }
  const snap = store.single('excel');
  if (snap && types.terminy) {
    const open = new Map((snap.patients || []).filter(excelOpen).map((p) => [p.code, p]));
    const add = (p, iso, cat, title, sub, key) => {
      const d = iso ? new Date(iso) : null;
      if (!inRange(d) || (code && p.code !== code)) return;
      if (seen.has(`${p.code}|${toDateInput(d)}|${fold(title)}`)) return;
      out.push({ key, at: d, allDay: isMidnight(d), cat, title, sub, code: p.code, personal: false, done: false, remind: false, source: 'excel', ref: p });
    };
    for (const p of open.values()) {
      add(p, p.termin, 'krok', p.dalsi || 'Další krok', p.faze || '', 'x-t-' + p.code);
      add(p, p.mdt, 'mdt', 'Onkoboard', p.podklady === 'Ano' ? 'podklady kompletní' : p.podklady ? 'podklady: ' + p.podklady : '', 'x-m-' + p.code);
    }
    (snap.exams || []).forEach((x, i) => {
      const p = open.get(x.code);
      if (p) add({ ...p, code: x.code }, x.termin, 'vys', x.typ || 'Vyšetření', [x.prac, x.stav].filter(Boolean).join(' · '), `x-e-${x.code}-${i}`);
    });
  }
  out.sort((x, y) => (x.at - y.at) || (Number(y.allDay) - Number(x.allDay)) || String(x.code).localeCompare(String(y.code)));
  return out;
}
/** Položky rozdělené po dnech: { 'YYYY-MM-DD': [...] } */
export function byDay(items) {
  const m = {};
  for (const it of items) (m[toDateInput(it.at)] ||= []).push(it);
  return m;
}

// --- pacienti (jen kódy)
export function patientIndex() {
  const map = new Map();
  const get = (code) => {
    if (!map.has(code)) map.set(code, { code, program: programOf(code), excel: null, record: null, notes: [], events: [], logs: [], exams: [] });
    return map.get(code);
  };
  const snap = store.single('excel');
  if (snap) {
    for (const p of snap.patients || []) if (PATIENT_RE.test(p.code)) get(p.code).excel = p;
    for (const x of snap.exams || []) if (PATIENT_RE.test(x.code)) get(x.code).exams.push(x);
  }
  for (const r of store.all('patient')) if (PATIENT_RE.test(r.code)) get(r.code).record = r;
  for (const n of store.all('note')) if (n.patient && PATIENT_RE.test(n.patient)) get(n.patient).notes.push(n);
  for (const e of store.all('event')) if (e.patient && PATIENT_RE.test(e.patient)) get(e.patient).events.push(e);
  for (const l of store.all('log')) if (l.patient && PATIENT_RE.test(l.patient)) get(l.patient).logs.push(l);
  const t0 = startOfDay();
  for (const p of map.values()) {
    const dates = [...p.events.map((e) => e.start), p.excel && excelOpen(p.excel) ? p.excel.termin : null, p.excel && excelOpen(p.excel) ? p.excel.mdt : null, ...p.exams.map((x) => x.termin)]
      .filter(Boolean).map((s) => new Date(s)).filter((d) => d >= t0).sort((x, y) => x - y);
    p.next = dates[0] || null;
    p.openTasks = p.notes.filter((n) => !n.done).length;
    p.popup = p.notes.filter((n) => n.popup && !n.done).length;
    const excelClosed = p.excel ? !excelOpen(p.excel) : null;
    p.closed = p.record && p.record.archived ? true : p.record ? false : excelClosed != null ? excelClosed : (!p.openTasks && !p.next);
  }
  return map;
}
export function patient(code) {
  return patientIndex().get(code) || { code, program: programOf(code), excel: null, record: null, notes: [], events: [], logs: [], exams: [], next: null, openTasks: 0, popup: 0, closed: false };
}
export const semCls = (s) => (/ČERVEN/i.test(s || '') ? 'red' : /ORANŽ/i.test(s || '') ? 'orange' : /ZELEN/i.test(s || '') ? 'green' : '');
export { startOfDay, addDays };
