// Offline vyhledávání v Příručce: bez diakritiky, lehký český stemmer, prefixy, překlepy a synonyma.
const MARKS = /[̀-ͯ]/g;
export function fold(s) { return (s || '').normalize('NFD').replace(MARKS, '').toLowerCase(); }

const STOP = new Set(('a i o u v k s z na se si je to ten ta te ti co jak kdyz kdy ze do od po pro pri by aby ale nebo jsem jsi jsou ' +
  'byl byla bylo bude budu mu mi ho ji jeho jeji jejich tak uz jen jeste take ktery ktera ktere kde kdo nez nas vas sve svuj me mne ' +
  'tobe tebe ono oni ony my vy on ona bez nad pod za mezi pred pres tam tady ted proc kam kudy jako jak jakmile ani at az pak tedy ' +
  'muj moje tvuj tvoje mam mas ma mame mate maji delat udelat dela mohu muzu muze muzes nemuzu chce chci chces potrebuji potrebuju ' +
  'neco nekdo nic nikdo vsechno vse kazdy dnes zitra treba hodne velmi jsme jste byt jeden jedna jedno dva tri').split(' '));

const SUFFIXES = ['atech', 'etem', 'atum', 'ovi', 'ove', 'ech', 'ich', 'eho', 'emi', 'emu', 'ete', 'eti', 'iho', 'imi', 'imu', 'ach',
  'ata', 'aty', 'ami', 'ymi', 'ych', 'ymu', 'ovy', 'ova', 'ovo', 'ou', 'em', 'es', 'um', 'ym', 'mi', 'am', 'at', 'ho', 'e', 'i', 'o',
  'u', 'y', 'a'];
export function stem(w) {
  if (w.length <= 3 || /^\d+$/.test(w)) return w;
  for (const s of SUFFIXES) if (w.endsWith(s) && w.length - s.length >= 3) return w.slice(0, -s.length);
  return w;
}
export function tokens(text, keepStop = false) {
  const out = [];
  for (const w of fold(text).split(/[^a-z0-9]+/)) {
    if (!w || (!keepStop && STOP.has(w))) continue;
    if (w.length === 1 && !/\d/.test(w)) continue;
    out.push(w);
  }
  return out;
}

// hovorová slova → slova, která jsou v textech
const SYN = {
  sanitka: ['transport', 'prevoz', 'zds'], prevoz: ['transport', 'sanitka'], umrel: ['zemrel', 'umrti', 'smrt'], zemrel: ['umrti', 'smrt'],
  smrt: ['umrti', 'zemrel'], mrtvy: ['umrti', 'zemrel'], omdlel: ['kolaps', 'bezvedomi'], upadl: ['pad', 'kolaps'], spadl: ['pad'],
  nedycha: ['resuscitace', 'kpr'], infarkt: ['hrudi', 'kolaps'], krvaci: ['krvaceni'], horecka: ['teplota', 'horecka'], teplota: ['horecka'],
  sebevrazda: ['suicid', 'sebevrazedn'], zabit: ['sebevrazd'], zabije: ['sebevrazd'], zemrit: ['sebevrazd', 'umrti'], rve: ['agres'], kric: ['agres', 'konflikt'], nadava: ['agres', 'vulgarn'],
  vyhrozuje: ['agres', 'vyhruz'], opily: ['alkohol'], drogy: ['alkohol', 'navykov'], gdpr: ['osobni', 'udaj'], nis: ['system', 'vypadek'],
  pocitac: ['it', 'system'], mail: ['email'], email: ['mail'], heslo: ['phishing', 'it'], zapomnela: ['zapomenut'], zapomnel: ['zapomenut'], novinar: ['media'], policie: ['policist'],
  nemluvi: ['tlumoc', 'jazyk'], cizinec: ['tlumoc', 'pojisteni', 'jazyk'], ukrajinec: ['tlumoc', 'cizinec'], neslysi: ['neslysic'],
  doktor: ['lekar'], doktorka: ['lekar'], sestricka: ['sestra'], vysledky: ['vysledek', 'histologi'], mdt: ['onkoboard'], onkoboard: ['mdt'],
  penize: ['financ', 'davk'], prachy: ['financ'], dluhy: ['financ', 'dluh'], neschopenka: ['pracovni', 'neschopn'], paruka: ['vlas'],
  prsa: ['prs'], strevo: ['kolorekt', 'strev'], slinivka: ['pankreas'], konecnik: ['rektum'], stomie: ['vyvod'], vyvod: ['stomie'],
  hospic: ['paliativ'], umirani: ['paliativ', 'umrti'], placek: ['plac', 'rozrusen'], breci: ['plac', 'rozrusen'], panika: ['uzkost'],
  stres: ['vyhoreni', 'zatez'], unava: ['vyhoreni'], chyba: ['chyb', 'nezadouci'], stiznost: ['stiznost'], ztratil: ['ztrata'],
};

function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

const plain = (md) => (md || '').replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, '$1')
  .replace(/\{\{([^}]+)\}\}/g, '$1').replace(/[*_>#`]/g, '').replace(/^\s*[-\d.]+\s+/gm, '');

/** docs: [{key, fields: [[text, weight], ...], ...}] */
export function buildIndex(docs) {
  const inv = new Map();
  const N = docs.length;
  docs.forEach((d, di) => {
    const seen = new Map();
    for (const [text, w] of d.fields) {
      for (const t of tokens(text)) {
        const s = stem(t);
        seen.set(s, Math.max(seen.get(s) || 0, w));
      }
    }
    for (const [s, w] of seen) {
      let arr = inv.get(s);
      if (!arr) inv.set(s, (arr = []));
      arr.push([di, w]);
    }
  });
  const vocab = [...inv.keys()];
  const idf = new Map(vocab.map((s) => [s, Math.log(1 + N / inv.get(s).length)]));
  return { docs, inv, vocab, idf };
}

function expand(index, qs) {
  // vrací [[stem, faktor], ...] pro jeden dotazový token
  const out = new Map();
  const add = (s, f) => { if ((out.get(s) || 0) < f) out.set(s, f); };
  if (index.inv.has(qs)) add(qs, 1);
  for (const v of index.vocab) {
    if (v === qs) continue;
    if (qs.length >= 3 && v.startsWith(qs)) add(v, qs.length >= 5 ? 0.8 : 0.6);
    else if (v.length >= 5 && qs.startsWith(v)) add(v, 0.7);
  }
  if (out.size === 0 && qs.length >= 4) {
    const max = qs.length >= 8 ? 2 : 1;
    for (const v of index.vocab) {
      if (Math.abs(v.length - qs.length) > max) continue;
      const d = lev(qs, v, max);
      if (d <= max) add(v, d === 1 ? 0.55 : 0.4);
    }
  }
  return out;
}

export function search(index, query, { limit = 60 } = {}) {
  const raw = tokens(query);
  if (!raw.length) return [];
  const groups = raw.map((t) => {
    const m = expand(index, stem(t));
    for (const syn of SYN[t] || []) for (const [s, f] of expand(index, stem(syn))) if ((m.get(s) || 0) < f * 0.9) m.set(s, f * 0.9);
    return m;
  });
  const scores = new Map();
  const hits = new Map();
  groups.forEach((m, gi) => {
    const best = new Map();
    for (const [s, f] of m) {
      const idf = index.idf.get(s) || 1;
      for (const [di, w] of index.inv.get(s) || []) {
        const sc = w * f * idf;
        if ((best.get(di) || 0) < sc) best.set(di, sc);
      }
    }
    for (const [di, sc] of best) {
      scores.set(di, (scores.get(di) || 0) + sc);
      hits.set(di, (hits.get(di) || 0) | (1 << Math.min(gi, 30)));
    }
  });
  const all = (1 << Math.min(groups.length, 31)) - 1;
  const fq = fold(query).trim();
  let res = [...scores].map(([di, sc]) => {
    const d = index.docs[di];
    const full = (hits.get(di) & all) === all;
    let bonus = 0;
    if (fq.length >= 3 && fold(d.title).includes(fq)) bonus += 8;
    if (d.boost) bonus += d.boost;
    return { doc: d, score: sc + bonus + (full ? 20 : 0), full };
  });
  const anyFull = res.some((r) => r.full);
  if (anyFull && groups.length > 1) res = res.filter((r) => r.full || r.score > 25);
  res.sort((a, b) => b.score - a.score);
  return res.slice(0, limit);
}

/** Úryvek textu kolem prvního nalezeného slova (diakritika zůstane). */
export function snippet(text, query, len = 150) {
  const p = plain(text).replace(/\s+/g, ' ').trim();
  const f = fold(p);
  let pos = -1;
  for (const t of tokens(query)) {
    const s = stem(t).slice(0, Math.max(3, stem(t).length));
    const i = f.indexOf(s);
    if (i >= 0 && (pos < 0 || i < pos)) pos = i;
  }
  if (pos < 0) return p.slice(0, len) + (p.length > len ? '…' : '');
  const start = Math.max(0, pos - 50);
  return (start > 0 ? '…' : '') + p.slice(start, start + len) + (start + len < p.length ? '…' : '');
}

export { plain };
