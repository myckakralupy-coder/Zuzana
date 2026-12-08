import fs from 'node:fs';
import { buildIndex, search, snippet } from '../src/kb/search.js';
import { makeDocs } from '../src/kb/docs.js';
const kb = JSON.parse(fs.readFileSync(new URL('../dist/kb.json', import.meta.url)));
const t0 = performance.now();
const idx = buildIndex(makeDocs(kb));
console.log('index', Math.round(performance.now() - t0), 'ms, docs', idx.docs.length, 'vocab', idx.vocab.length);
const qs = process.argv.slice(2).length ? process.argv.slice(2) : [
  'pacient nepřišel', 'pacient neprisel', 'nedýchá', 'nedycha', 'sebevrazda', 'chce se zabít', 'agresivní příbuzný',
  'poslala jsem mail spatne', 'histologie chybí', 'horečka chemoterapie', 'zloutenka', 'sanitka', 'paruka', 'HER2', 'BI-RADS',
  'kolik mi zbyva', 'policie', 'novinar', 'vypadek nisu', 'stomie prosakuje', 'umrel pacient', 'rodina chce informace',
  'tlumocnik', 'ukrajinec', 'neslysici', 'pozar', 'jehla', 'dlouhodobé ošetřovné', 'invalidni duchod', 'krize linka',
  'onkoboard chybi podklady', 'fast track', 'pacinet nebere telefon', 'vyhoreni', 'zapomnela jsem heslo', 'Whipple', 'CEA', 'R0',
];
for (const q of qs) {
  const t = performance.now();
  const r = search(idx, q, { limit: 4 });
  console.log(`\n[${q}] ${Math.round(performance.now() - t)}ms`);
  for (const x of r) console.log('  ', x.score.toFixed(1), x.doc.kind.padEnd(8), x.doc.title);
}
