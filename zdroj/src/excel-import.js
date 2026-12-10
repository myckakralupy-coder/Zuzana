// Načtení Excelu koordinace přímo v zařízení (nic se neodesílá). Bere se jen to, co aplikace smí mít:
// kódy pacientů a stav koordinace, vyšetření podle kódu, adresář lékařů a pracovišť, případně Zápisník.
// Jména, rodná čísla, diagnózy a poznámky z listů pacientů se NEČTOU.
import { hashStr, normCode, PATIENT_RE } from './util.js';

const PROGRAM_SHEETS = ['Mamologie', 'Proktologie', 'Pankreas'];
const RC_RE = /\b\d{6}\s?\/?\s?\d{3,4}\b/g;
const clean = (v) => (v == null ? '' : String(v).replace(RC_RE, '[RČ odstraněno]').trim());
const norm = (s) => String(s == null ? '' : s).trim().toLowerCase();

function toDate(v) {
  // Excel ukládá čas jako zlomek dne – kvůli zaokrouhlení vychází např. 12:59:59,999 místo 13:00 → zaokrouhlit na minutu.
  if (v instanceof Date && !isNaN(v)) return new Date(Math.round(v.getTime() / 60000) * 60000);
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const u = new Date(Math.round((v - 25569) * 1440) * 60000); // sériové číslo = místní čas bez časového pásma
    return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes());
  }
  if (typeof v === 'string') {
    const m = v.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  }
  return null;
}
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : (typeof v === 'string' && /^\s*\d+([.,]\d+)?\s*$/.test(v) ? Number(v.replace(',', '.')) : null));
const iso = (d) => (d ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()).toISOString() : null);

/** Najde řádek záhlaví (obsahuje všechny povinné nadpisy) a vrátí řádky jako objekty jen s vybranými sloupci. */
function readTable(XLSX, ws, required, wanted) {
  if (!ws || !ws['!ref']) return [];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, blankrows: false });
  let hi = -1, map = {};
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const r = rows[i].map(norm);
    if (required.every((h) => r.includes(norm(h)))) { hi = i; r.forEach((h, j) => { if (h && map[h] == null) map[h] = j; }); break; }
  }
  if (hi < 0) return [];
  const out = [];
  out.cols = new Set(Object.keys(map));
  for (let i = hi + 1; i < rows.length; i++) {
    const r = rows[i], o = {};
    for (const w of wanted) { const j = map[norm(w)]; o[w] = j == null ? null : r[j]; }
    out.push(o);
  }
  return out;
}

export async function parseWorkbook(file) {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  const result = { fileName: file.name, patients: [], exams: [], contacts: [], notes: [], warnings: [], has: {} };

  for (const sh of PROGRAM_SHEETS) {
    const rows = readTable(XLSX, wb.Sheets[sh], ['ID', 'Další krok'], [
      'ID', 'Program', 'Fast-track', 'Semafor', 'Fáze', 'Dny od dne 0', 'Upozornění', 'Další krok', 'Termín dalšího kroku',
      'Stav případu', 'Datum MDT', 'Podklady na MDT kompletní', 'Stav vyšetření', 'V koordinaci', 'Den 0 – písemná žádost',
      // lhůty a stav (bez jmen a bez obsahu závěru MDT – jen jestli je vyplněný)
      '1. kontakt s pacientem', 'Limit 1. kontakt', 'Limit staging', 'Limit staging → MDT', 'Závěr MDT – léčba',
      'Den 0 → závěr MDT (dny)', 'Závěr MDT v limitu', 'Čeká se na (bez výsledku)']);
    if (rows.cols && rows.cols.has(norm('1. kontakt s pacientem'))) result.has.kontakt1 = true;
    for (const r of rows) {
      const code = normCode(r['ID']);
      if (!PATIENT_RE.test(code) || !clean(r['Fáze'])) continue; // prázdný řádek
      const term = toDate(r['Termín dalšího kroku']), mdt = toDate(r['Datum MDT']), d0 = toDate(r['Den 0 – písemná žádost']);
      result.patients.push({
        code, sheet: sh, program: clean(r['Program']), ft: clean(r['Fast-track']) === 'Ano', semafor: clean(r['Semafor']),
        faze: clean(r['Fáze']), dny: typeof r['Dny od dne 0'] === 'number' ? r['Dny od dne 0'] : null, upoz: clean(r['Upozornění']),
        dalsi: clean(r['Další krok']), termin: iso(term), stav: clean(r['Stav případu']) || 'Otevřený', mdt: iso(mdt),
        podklady: clean(r['Podklady na MDT kompletní']), staging: clean(r['Stav vyšetření']), open: clean(r['V koordinaci']) !== 'Ne', den0: iso(d0),
        kontakt1: iso(toDate(r['1. kontakt s pacientem'])), lim1: num(r['Limit 1. kontakt']), limSt: num(r['Limit staging']), limMdt: num(r['Limit staging → MDT']),
        mdtDone: !!clean(r['Závěr MDT – léčba']) && clean(r['Závěr MDT – léčba']) !== 'Doplnit staging a znovu MDT',
        dnyMdt: num(r['Den 0 → závěr MDT (dny)']), vLimitu: clean(r['Závěr MDT v limitu']), ceka: clean(r['Čeká se na (bez výsledku)']),
      });
    }
  }
  if (!result.patients.length) result.warnings.push('Nenašla jsem listy Mamologie, Proktologie a Pankreas s vyplněnými pacienty.');

  const ex = readTable(XLSX, wb.Sheets['Vyšetření'], ['Typ vyšetření', 'ID pacienta'], ['ID pacienta', 'Typ vyšetření', 'Stav', 'Termín vyšetření', 'Pracoviště', 'Upozornění', 'Pacient v koordinaci']);
  for (const r of ex) {
    const code = normCode(r['ID pacienta']);
    if (!PATIENT_RE.test(code) || !clean(r['Typ vyšetření'])) continue;
    const st = clean(r['Stav']);
    if (['Výsledek k dispozici', 'Nebude se provádět'].includes(st)) continue;
    result.exams.push({ code, typ: clean(r['Typ vyšetření']), stav: st, termin: iso(toDate(r['Termín vyšetření'])), prac: clean(r['Pracoviště']), upoz: clean(r['Upozornění']) });
  }

  const ad = readTable(XLSX, wb.Sheets['Adresář'], ['Jméno / název', 'Role'], ['ID', 'Jméno / název', 'Role', 'Pracoviště', 'Linka / telefon', 'Služební mobil', 'Mobil', 'E-mail', 'Jak objednat', 'Dny a časy', 'Poznámka']);
  for (const r of ad) {
    const name = clean(r['Jméno / název']);
    if (!name) continue;
    result.contacts.push({
      excelId: clean(r['ID']) || 'A-' + hashStr(name), name, role: clean(r['Role']), workplace: clean(r['Pracoviště']), line: clean(r['Linka / telefon']),
      workMobile: clean(r['Služební mobil']), mobile: clean(r['Mobil']), email: clean(r['E-mail']), howTo: clean(r['Jak objednat']), hours: clean(r['Dny a časy']), note: clean(r['Poznámka']),
    });
  }

  const zap = readTable(XLSX, wb.Sheets['Zápisník'], ['Připomenout', 'Co udělat / poznámka'], ['Připomenout', 'Čas', 'Typ', 'Pacient', 'Co udělat / poznámka', 'Hotovo', 'Jak to dopadlo']);
  for (const r of zap) {
    const text = clean(r['Co udělat / poznámka']);
    if (!text) continue;
    const d = toDate(r['Připomenout']);
    let t = r['Čas'];
    if (d && t != null) {
      if (t instanceof Date) d.setHours(t.getHours(), t.getMinutes());
      else if (typeof t === 'number') { const mins = Math.round((t % 1) * 1440); d.setHours(Math.floor(mins / 60), mins % 60); }
      else if (typeof t === 'string' && /^\d{1,2}:\d{2}/.test(t)) { const [hh, mm] = t.split(':'); d.setHours(+hh, +mm); }
    }
    const code = normCode(r['Pacient']);
    const key = hashStr([d ? d.toISOString() : '', text].join('|')).toString(16).padStart(8, '0');
    result.notes.push({
      id: `00000000-0000-4000-9000-0000${key}`.slice(0, 36), kind: clean(r['Typ']) || 'Poznámka', title: text.slice(0, 140), text: text.length > 140 ? text : '',
      patient: PATIENT_RE.test(code) ? code : '', remindAt: d ? d.toISOString() : null, done: clean(r['Hotovo']) === 'Ano', outcome: clean(r['Jak to dopadlo']),
    });
  }
  return result;
}

// --- export kontaktů do listu Kontakty (sloupce B–J)
export const LISTS = {
  kanal: ['Telefon', 'Osobně', 'E-mail', 'Zpráva v NIS', 'Dopis'],
  skym: ['Pacient', 'Rodina / blízký', 'Ošetřující lékař', 'Sestra', 'Diagnostické pracoviště', 'Praktický lékař', 'Jiná nemocnice', 'Sekretariát MDT', 'Jiné'],
  duvod: ['Objednání vyšetření', 'Připomenutí termínu', 'Výsledky / podklady pro MDT', 'Informace o dalším postupu', 'Řešení bariéry', 'Předání podpůrné službě', 'Jiné'],
  vysledek: ['Vyřízeno', 'Čeká se na odpověď', 'Nedovoláno', 'Eskalováno lékaři'],
};
const tsvCell = (s) => String(s == null ? '' : s).replace(/[\t\r\n]+/g, ' ').trim();
export function logsToTSV(logs) {
  return logs.map((l) => {
    const d = new Date(l.at);
    return [`${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`, l.patient, l.channel, l.withWhom, l.reason, l.result, l.note, l.billed || '', l.minutes || '']
      .map(tsvCell).join('\t');
  }).join('\n');
}

/** Termíny vyšetření zapsané v aplikaci → řádky pro list Vyšetření (sloupce Pacient až Poznámka). */
export function eventsToTSV(events) {
  const pad = (n) => String(n).padStart(2, '0');
  return events.map((e) => {
    const d = new Date(e.start);
    const when = `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}` + (e.allDay ? '' : ` ${d.getHours()}:${pad(d.getMinutes())}`);
    return [e.patient, e.title, 'Objednáno', '', when, '', e.place || '', '', e.text || ''].map(tsvCell).join('\t');
  }).join('\n');
}
