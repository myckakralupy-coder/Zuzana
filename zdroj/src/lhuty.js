// Hlídač lhůt, onkoboard, ranní přehled, konec dne a vývoj čísel – výpočty bez vzhledu.
// Lhůty podle procesu: den 0 = písemná žádost; 1. kontakt do 2 prac. dnů; vyšetření (staging) do 21 dnů (pankreas 14);
// onkoboard do 7 dnů po vyšetřeních. Limity se berou z Excelu, když v něm jsou.
import * as store from './store.js';
import { startOfDay, addDays, atTime, isWorkday, toDateInput, fmtTime, plural } from './util.js';
import { collectItems, programOf } from './agenda.js';

const DAY = 86400000;
const WD = ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'];

/** Stabilní UUID z textu (stejné na všech zařízeních → upozornění se nezdvojí). */
export function uuidFrom(s) {
  const h = (seed) => { let x = seed >>> 0; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; return (x >>> 0).toString(16).padStart(8, '0'); };
  const hex = h(2166136261) + h(0x9747b28c) + h(0x85ebca6b) + h(0xc2b2ae35);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
export function addWorkdays(d, n) { let x = startOfDay(d), k = 0; while (k < n) { x = addDays(x, 1); if (isWorkday(x)) k++; } return x; }
export function prevWorkday(d) { let x = addDays(startOfDay(d), -1); while (!isWorkday(x)) x = addDays(x, -1); return x; }
/** Poslední pracovní den v daný den nebo před ním (lhůta v sobotu → hlídat v pátek). */
export function workdayOnOrBefore(d) { let x = startOfDay(d); while (!isWorkday(x)) x = addDays(x, -1); return x; }
function dayWord(target, base) {
  const diff = Math.round((startOfDay(target) - startOfDay(base)) / DAY);
  return diff === 0 ? 'dnes' : diff === 1 ? 'zítra' : WD[target.getDay()];
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- lhůty
const isPankreas = (p) => (p.code || '').startsWith('PA') || p.sheet === 'Pankreas';
export const limits = (p) => ({ l1: p.lim1 ?? 2, st: p.limSt ?? (isPankreas(p) ? 14 : 21), mdt: p.limMdt ?? 7 });
export const activeExcel = (p) => p.open && !['Uzavřený', 'Pozastavený'].includes(p.stav) && !p.mdtDone;
export const DL_LABEL = { kontakt1: '1. kontakt s pacientem', staging: 'Vyšetření kompletní', mdt: 'Závěr onkoboardu', mdtLate: 'Onkoboard je až po lhůtě' };

/** Lhůty jednoho pacienta: [{kind, label, code, due, days, status: over|today|soon|ok|late}] */
export function deadlinesOf(p, snap, now = new Date()) {
  if (!p || !activeExcel(p) || !p.den0) return [];
  const d0 = startOfDay(new Date(p.den0)), t0 = startOfDay(now), L = limits(p), out = [];
  const st = (due) => { const days = Math.round((due - t0) / DAY); return { days, status: days < 0 ? 'over' : days === 0 ? 'today' : days <= 3 ? 'soon' : 'ok' }; };
  if (snap && snap.has && snap.has.kontakt1 && !p.kontakt1 && !p.mdt) { const due = addWorkdays(d0, L.l1); out.push({ kind: 'kontakt1', due, ...st(due) }); }
  if (p.staging !== 'Kompletní' && !p.mdt) { const due = addDays(d0, L.st); out.push({ kind: 'staging', due, ...st(due) }); }
  const mdtDue = addDays(d0, L.st + L.mdt);
  if (!p.mdt) out.push({ kind: 'mdt', due: mdtDue, ...st(mdtDue) });
  else if (startOfDay(new Date(p.mdt)) > mdtDue) out.push({ kind: 'mdtLate', due: mdtDue, days: Math.round((mdtDue - t0) / DAY), status: 'late' });
  return out.map((x) => ({ ...x, code: p.code, ft: !!p.ft, label: DL_LABEL[x.kind] }));
}
export function allDeadlines(now = new Date()) {
  const snap = store.single('excel');
  if (!snap) return [];
  const out = [];
  for (const p of snap.patients || []) out.push(...deadlinesOf(p, snap, now));
  return out.sort((a, b) => (a.due - b.due) || String(a.code ?? '').localeCompare(String(b.code ?? '')));
}
export function dueText(dl) {
  if (dl.status === 'late') return 'po lhůtě';
  if (dl.days < 0) return `po lhůtě ${-dl.days} ${plural(-dl.days, 'den', 'dny', 'dní')}`;
  if (dl.days === 0) return 'dnes';
  if (dl.days === 1) return 'zítra';
  return `za ${dl.days} ${plural(dl.days, 'den', 'dny', 'dní')}`;
}

// ---------- onkoboard
export const MDT_CHECK = [
  ['prihlasen', 'Pacient je přihlášený na program onkoboardu'],
  ['histologie', 'Histologie je v NIS (nebo je jasné, kdy bude)'],
  ['zobrazovaci', 'Zobrazovací vyšetření jsou popsaná, snímky v PACS'],
  ['externi', 'Externí výsledky a snímky dorazily (nebo nejsou potřeba)'],
  ['lab', 'Laboratoř a další vyšetření podle programu jsou hotová'],
  ['lekar', 'Lékař ví, co případně chybí, a rozhodl, že případ zůstává na programu'],
  ['excel', 'V Excelu je datum MDT a „Podklady na MDT kompletní“'],
];
export const PROGRAM_EXAMS = {
  MA: 'mamografie / UZ prsu, biopsie a histologie, MR prsu, CT hrudníku a břicha, scintigrafie skeletu, PET/CT, předoperační vyšetření',
  PR: 'kolonoskopie, biopsie a histologie, CT břicha a hrudníku, MR pánve (rektum), laboratoř a markery, PET/CT, předoperační vyšetření',
  PA: 'CT břicha a hrudníku, endosonografie (EUS), biopsie a histologie, laboratoř a markery, MR břicha / MRCP, PET/CT, předoperační vyšetření',
};
export const prepId = (code, date) => uuidFrom(`mdtprep|${code}|${date}`);
export function prepOf(code, date) { return store.get(prepId(code, date)) || null; }
export function prepProgress(code, date) {
  const p = prepOf(code, date);
  const n = p ? MDT_CHECK.filter(([k]) => p.checks && p.checks[k]).length : 0;
  return { done: n, total: MDT_CHECK.length, prep: p };
}
/** Onkoboardy v rozsahu: [{date, at, patients: [{code, program, podklady, ceka, ft, source}]}] */
export function mdtBoard(from = addDays(startOfDay(), -7), to = addDays(startOfDay(), 60)) {
  const snap = store.single('excel');
  const byCode = new Map(((snap && snap.patients) || []).map((p) => [p.code, p]));
  const map = new Map();
  const add = (iso, entry) => {
    const d = new Date(iso);
    if (isNaN(d) || d < from || d >= to) return;
    const k = toDateInput(d);
    if (!map.has(k)) map.set(k, { date: k, at: startOfDay(d), patients: [] });
    const g = map.get(k);
    if (!g.patients.some((x) => x.code === entry.code)) g.patients.push(entry);
  };
  for (const p of byCode.values()) {
    if (p.mdt && p.open && p.stav !== 'Uzavřený') add(p.mdt, { code: p.code, program: programOf(p.code), podklady: p.podklady, ceka: p.ceka, ft: !!p.ft, done: !!p.mdtDone, source: 'excel' });
  }
  for (const e of store.all('event')) {
    if (e.cat === 'mdt' && e.patient) { const x = byCode.get(e.patient); add(e.start, { code: e.patient, program: programOf(e.patient), podklady: x ? x.podklady : '', ceka: x ? x.ceka : '', ft: !!(x && x.ft), done: false, source: 'event' }); }
  }
  const out = [...map.values()].sort((a, b) => a.at - b.at);
  for (const g of out) {
    g.patients.sort((a, b) => String(a.code ?? '').localeCompare(String(b.code ?? '')));
    for (const p of g.patients) { const pr = prepProgress(p.code, g.date); p.checks = pr.done; p.ready = p.podklady === 'Ano' || pr.done === pr.total; }
  }
  return out;
}

// ---------- konec dne
export const dayId = (date) => uuidFrom(`den|${date}`);
export const dayClosed = (d) => { const x = store.get(dayId(toDateInput(d))); return !!(x && x.closedAt); };

// ---------- ranní přehled (text na daný den)
export function morningText(day, now = new Date()) {
  const d0 = startOfDay(day), d1 = addDays(d0, 1), isToday = toDateInput(d0) === toDateInput(now);
  const terms = collectItems(d0, d1, { types: { terminy: true, ukoly: false, osobni: false } }).length;
  const personal = collectItems(d0, d1, { types: { terminy: false, ukoly: false, osobni: true } }).length;
  const notes = store.all('note').filter((n) => !n.done && n.remindAt && !n.personal && (new Date(n.remindAt) < d1) && (isToday || new Date(n.remindAt) >= d0)).length;
  const dls = allDeadlines(day).filter((x) => x.status === 'today' || x.status === 'over').length;
  const mdt = mdtBoard(d0, d1)[0];
  const parts = [];
  if (terms) parts.push(`${terms} ${plural(terms, 'termín', 'termíny', 'termínů')}`);
  if (notes) parts.push(`${notes} ${plural(notes, 'úkol', 'úkoly', 'úkolů')}`);
  if (dls) parts.push(`${dls} ${plural(dls, 'lhůta', 'lhůty', 'lhůt')}`);
  if (mdt) parts.push(`onkoboard (${mdt.patients.length} ${plural(mdt.patients.length, 'pacient', 'pacienti', 'pacientů')})`);
  if (personal) parts.push(`osobní ${personal}`);
  if (!parts.length) return null;
  return 'Dobré ráno! Dnes: ' + parts.join(' · ');
}

const PHRASE = { kontakt1: '1. kontakt s pacientem', staging: 'vyšetření kompletní', mdt: 'závěr onkoboardu' };

// ---------- automatická upozornění (kandidáti; watcher z nich udělá položky typu 'alert')
const hm = (s, def) => { const [h, m] = String(s || def).split(':').map(Number); return [Number.isFinite(h) ? h : 7, Number.isFinite(m) ? m : 0]; };
const at = (day, hhmm, plus = 0) => { const [h, m] = hm(hhmm, '07:00'); return new Date(atTime(day, h, m).getTime() + plus * 60000); };

export function computeAlerts(now = new Date(), cfg) {
  const T = cfg.types || {};
  const out = [];
  const t0 = startOfDay(now);
  const days = [];
  for (let d = t0; days.length < 10; d = addDays(d, 1)) if (isWorkday(d)) days.push(d);
  const horizon = addDays(days[days.length - 1], 1);
  const push = (kind, day, when, title, open, extra = '') => out.push({ id: uuidFrom(`alert|${kind}|${toDateInput(day)}|${extra}`), kind, date: toDateInput(day), remindAt: when.toISOString(), title, open });

  const dls = T.lhuty ? allDeadlines(now).filter((x) => x.status !== 'late') : [];
  const board = T.onkoboard ? mdtBoard(t0, addDays(horizon, 4)) : [];
  let exams = [];
  if (T.priprava) {
    exams = collectItems(addDays(t0, 1), addDays(horizon, 4), { types: { terminy: true, ukoly: false, osobni: false } })
      .filter((it) => it.code && it.cat === 'vys');
  }
  for (const day of days) {
    const k = toDateInput(day);
    if (T.ranni) { const txt = morningText(day, now); if (txt) push('ranni', day, at(day, cfg.from), txt, '#/'); }
    if (T.konec && !dayClosed(day)) push('konec', day, at(day, cfg.endOfDay || '15:00'), 'Konec dne: uzavři den – co se povedlo a co čeká zítra. Zabere to pár minut.', '#/konec-dne');
    if (T.lhuty) {
      const items = [];
      for (const x of dls) {
        const last = workdayOnOrBefore(x.due);
        const early = x.kind === 'kontakt1' ? null : workdayOnOrBefore(addDays(x.due, -3));
        const what = PHRASE[x.kind] || x.label.toLowerCase();
        if (toDateInput(last) === k) items.push(`${x.code}: ${what} – ${toDateInput(x.due) === k ? 'dnes je poslední den' : 'poslední den je ' + dayWord(x.due, day)}`);
        else if (early && toDateInput(early) === k) { const n = Math.round((startOfDay(x.due) - day) / DAY); items.push(`${x.code}: ${what} do ${x.due.getDate()}. ${x.due.getMonth() + 1}. (za ${n} ${plural(n, 'den', 'dny', 'dní')})`); }
      }
      if (items.length) push('lhuty', day, at(day, cfg.from, 30), 'Lhůty: ' + items.slice(0, 4).join('; ') + (items.length > 4 ? ` a další ${items.length - 4}` : ''), '#/lhuty');
    }
    for (const g of board) {
      if (toDateInput(prevWorkday(g.at)) !== k) continue;
      const missing = g.patients.filter((p) => !p.ready).map((p) => p.code);
      const n = g.patients.length;
      push('mdt', day, at(day, cfg.from, 60), `${cap(dayWord(g.at, day))} onkoboard (${n} ${plural(n, 'pacient', 'pacienti', 'pacientů')})` + (missing.length ? ` – zkontroluj podklady: ${missing.join(', ')}` : ' – podklady vypadají kompletně ✓'), `#/onkoboard?d=${g.date}`, g.date);
    }
    if (T.priprava) {
      const list = exams.filter((it) => toDateInput(prevWorkday(it.at)) === k);
      if (list.length) {
        const txt = list.slice(0, 4).map((it) => `${it.code} ${it.title}${it.allDay ? '' : ' ' + fmtTime(it.at)}`).join(', ');
        const first = list[0].at;
        push('priprava', day, at(day, cfg.from, 120), `${cap(dayWord(first, day))} vyšetření: ${txt}${list.length > 4 ? ` a další ${list.length - 4}` : ''} – připomeň pacientům termín a přípravu.`, `#/kalendar?v=seznam&d=${toDateInput(first)}`);
      }
    }
  }
  return out;
}

// ---------- vývoj čísel (z posledního Excelu; měsíce podle data MDT)
export function kpiByMonth(months = 6, now = new Date()) {
  const snap = store.single('excel');
  if (!snap) return [];
  const res = [];
  for (let i = months - 1; i >= 0; i--) {
    const m0 = new Date(now.getFullYear(), now.getMonth() - i, 1), m1 = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const list = (snap.patients || []).filter((p) => p.mdt && new Date(p.mdt) >= m0 && new Date(p.mdt) < m1 && p.den0);
    const days = list.map((p) => (typeof p.dnyMdt === 'number' ? p.dnyMdt : Math.round((startOfDay(new Date(p.mdt)) - startOfDay(new Date(p.den0))) / DAY))).filter((d) => d >= 0).sort((a, b) => a - b);
    const median = days.length ? (days.length % 2 ? days[(days.length - 1) / 2] : Math.round((days[days.length / 2 - 1] + days[days.length / 2]) / 2)) : null;
    const inLimit = list.filter((p) => (p.vLimitu ? p.vLimitu === 'Ano' : (() => { const L = limits(p); return (startOfDay(new Date(p.mdt)) - startOfDay(new Date(p.den0))) / DAY <= L.st + L.mdt; })())).length;
    const complete = list.filter((p) => p.podklady === 'Ano').length;
    res.push({ month: m0, count: list.length, median, inLimit, complete });
  }
  return res;
}
