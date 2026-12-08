// Načte Příručku (kb.json, je v offline mezipaměti) a postaví vyhledávací index.
import { buildIndex, search as doSearch } from './search.js';
import { makeDocs } from './docs.js';
import * as store from '../store.js';

let kb = null, index = null, loading = null, indexStamp = -1;
const byId = new Map();
const glossById = new Map();
const contactById = new Map();

export function loadKB() {
  if (kb) return Promise.resolve(kb);
  if (!loading) {
    loading = fetch('kb.json', { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error('Příručku se nepodařilo načíst');
      return r.json();
    }).then((data) => {
      kb = data;
      for (const e of kb.entries) byId.set(e.id, e);
      for (const g of kb.glossary) glossById.set(g.id, g);
      for (const c of kb.contacts) contactById.set(c.id, c);
      return kb;
    }).catch((e) => { loading = null; throw e; });
  }
  return loading;
}
export const getKB = () => kb;
export const entry = (id) => byId.get(id);
export const gloss = (id) => glossById.get(id);
export const contactKB = (id) => contactById.get(id);
export const catOf = (id) => kb && kb.cats.find((c) => c.id === id);

function ownDocs() {
  // Vlastní poznámky k heslům jsou také vidět ve vyhledávání (rozšifrované jen v paměti).
  return store.all('kbnote').filter((n) => n.text && byId.has(n.entryId)).map((n) => ({
    key: 'own-' + n.entryId, kind: 'poznamka', title: 'Moje poznámka: ' + byId.get(n.entryId).t, summary: n.text, urgency: 0,
    target: n.entryId, fields: [[n.text, 4], [byId.get(n.entryId).t, 3]], text: n.text,
  }));
}
export function getIndex() {
  if (!kb) return null;
  const stamp = store.all('kbnote').reduce((a, n) => a + (n.modifiedAt || '').length + (n.text || '').length, 0);
  if (!index || stamp !== indexStamp) { index = buildIndex(makeDocs(kb, ownDocs())); indexStamp = stamp; }
  return index;
}
export function search(q, opts) { const ix = getIndex(); return ix ? doSearch(ix, q, opts) : []; }

/** Kroky průvodce: číslované položky ze sekcí Hned / Postup (nebo první číslované sekce). */
export function stepsOf(e) {
  const pick = e.sec.filter(([t]) => /^(hned|postup|kroky|co dělat|struktura|ráno)/i.test(t));
  const src = pick.length ? pick : e.sec;
  const out = [];
  for (const [t, md] of src) for (const line of md.split('\n')) { const m = line.match(/^\d+\.\s+(.*)$/); if (m) out.push({ sec: t, text: m[1] }); }
  return out;
}
export function sayOf(e) { const s = e.sec.find(([t]) => /^co (říct|napsat|říct do vzkazu)/i.test(t)); return s ? s[1] : ''; }
export function dontOf(e) { const s = e.sec.find(([t]) => /^nedělej/i.test(t)); return s ? s[1] : ''; }

export const STEPS = [
  ['den0', 'Den 0', 'Přišel požadavek'],
  ['podklady', 'Podklady', 'Vyšetření a staging'],
  ['mdt', 'Onkoboard', 'Příprava a MDT'],
  ['plan', 'Po MDT', 'Závěr a předání'],
  ['lecba', 'Léčba', 'Už mimo koordinaci'],
  ['sledovani', 'Sledování', 'Po léčbě'],
  ['paliativa', 'Paliativa', 'Konec života'],
  ['kdykoli', 'Kdykoli', 'Krize a mimořádnosti'],
];
export const CRISIS = ['strom-zle-osobne', 'strom-zle-telefon', 'kolaps', 'strom-sebevrazda', 'strom-agrese', 'horecka-lecba', 'strom-unik-dat', 'pozar'];
export const AREA_LABEL = { vse: 'Vše', prs: 'Prs', kolorektum: 'Kolorektum', pankreas: 'Pankreas' };
