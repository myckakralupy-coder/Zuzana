// Sestaví Příručku z content/*.md do jednoho JSON (dist/kb.json). Spouští build.mjs, jde pustit i samostatně.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CONTENT = path.join(ROOT, 'content');

const TYPES = new Set(['situace', 'navod', 'pravo', 'pomoc', 'krok', 'strom', 'info']);
const STEPS = new Set(['den0', 'podklady', 'mdt', 'plan', 'lecba', 'sledovani', 'paliativa', 'kdykoli']);
const AREAS = new Set(['vse', 'prs', 'kolorektum', 'pankreas']);
const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

function fail(file, line, msg) { throw new Error(`${path.basename(file)}:${line}: ${msg}`); }

function parseEntries(file, text, cats, entries) {
  const lines = text.replace(/\r/g, '').split('\n');
  let cat = null, e = null, sec = null, node = null;
  const finish = () => {
    if (!e) return;
    if (e.y === 'strom') {
      if (!e.tree.nodes.start) fail(file, e._line, `rozcestník ${e.id} nemá uzel start`);
    }
    for (const s of e.sec) s[1] = s[1].join('\n').trim();
    e.sec = e.sec.filter((s) => s[1]);
    e.intro = e.intro.join('\n').trim();
    delete e._line;
    entries.push(e);
    e = null; sec = null; node = null;
  };
  lines.forEach((raw, i) => {
    const ln = i + 1;
    const line = raw.replace(/\s+$/, '');
    if (line.startsWith('# ')) { finish(); cat = { id: '', name: line.slice(2).trim(), desc: [] }; cats.push(cat); return; }
    if (line.startsWith('## ')) {
      finish();
      if (!cat) fail(file, ln, 'heslo před kategorií');
      e = { id: '', t: line.slice(3).trim(), c: cat.id, y: 'situace', p: 1, k: ['kdykoli'], o: ['vse'], kw: [], v: [], z: [],
        s: '', intro: [], sec: [], _line: ln };
      return;
    }
    if (!e) {
      if (!cat) return;
      const m = line.match(/^@kat\s+(\S+)/);
      if (m) cat.id = m[1]; else if (line.trim()) cat.desc.push(line.trim());
      return;
    }
    const meta = !sec && line.match(/^@(\w+)\s*(.*)$/);
    if (meta) {
      const [, k, v] = meta;
      if (k === 'id') e.id = v.trim();
      else if (k === 'typ') { if (!TYPES.has(v.trim())) fail(file, ln, 'neznámý typ ' + v); e.y = v.trim(); if (e.y === 'strom') e.tree = { nodes: {} }; }
      else if (k === 'pilne') e.p = Number(v);
      else if (k === 'krok') { e.k = list(v); for (const s of e.k) if (!STEPS.has(s)) fail(file, ln, 'neznámý krok ' + s); }
      else if (k === 'oblast') { e.o = list(v); for (const s of e.o) if (!AREAS.has(s)) fail(file, ln, 'neznámá oblast ' + s); }
      else if (k === 'klic') e.kw.push(...list(v));
      else if (k === 'viz') e.v.push(...list(v));
      else if (k === 'zdroj') e.z.push(v.trim());
      else fail(file, ln, 'neznámé meta ' + k);
      return;
    }
    if (!sec && !e.s && line.startsWith('> ')) { e.s = line.slice(2).trim(); return; }
    if (!sec && e.s && line.startsWith('> ')) { e.s += ' ' + line.slice(2).trim(); return; }
    if (line.startsWith('### ')) { sec = [line.slice(4).trim(), []]; e.sec.push(sec); node = null; return; }
    if (e.y === 'strom') {
      const q = line.match(/^\?\s*(\S+)\s*\|\s*(.+)$/);
      const end = line.match(/^!\s*(\S+)\s*\|\s*(.+)$/);
      const opt = line.match(/^-\s+(.+?)\s*→\s*(.+)$/);
      if (q) { node = { q: q[2].trim(), opts: [] }; e.tree.nodes[q[1]] = node; return; }
      if (end) { node = { end: end[2].trim(), body: [] }; e.tree.nodes[end[1]] = node; return; }
      if (node && node.opts && opt) { node.opts.push([opt[1].trim(), opt[2].trim()]); return; }
      if (node && node.body) { node.body.push(line); return; }
      if (node && node.opts && line.trim()) { node.note = ((node.note || '') + ' ' + line.trim()).trim(); return; }
    }
    (sec ? sec[1] : e.intro).push(line);
  });
  finish();
}

function parseItems(file, text, kind) {
  const out = [];
  let it = null;
  const lines = text.replace(/\r/g, '').split('\n');
  const done = () => { if (it) { it.d = it.d.join('\n').trim(); out.push(it); it = null; } };
  lines.forEach((raw, i) => {
    const line = raw.replace(/\s+$/, '');
    if (line.startsWith('#')) return;
    if (line.startsWith('= ')) {
      done();
      const [name, syn] = line.slice(2).split('|');
      it = kind === 'g'
        ? { t: name.trim(), syn: list((syn || '').replace(/;/g, ',')), o: ['vse'], d: [] }
        : { n: name.trim(), tel: [], web: '', mail: '', kdy: '', pro: '', kat: '', kw: [], d: [] };
      return;
    }
    if (!it) return;
    const m = line.match(/^@(\w+)\s*(.*)$/);
    if (m) {
      const [, k, v] = m;
      if (kind === 'g') { if (k === 'oblast') it.o = list(v); else fail(file, i + 1, 'neznámé meta ' + k); return; }
      if (k === 'tel') it.tel.push(v.trim());
      else if (k === 'klic') it.kw.push(...list(v));
      else if (['web', 'mail', 'kdy', 'pro', 'kat'].includes(k)) it[k] = v.trim();
      else fail(file, i + 1, 'neznámé meta ' + k);
      return;
    }
    it.d.push(line);
  });
  done();
  return out;
}

function parseAkademie(text) {
  const mods = [];
  let m = null, q = null;
  text.replace(/\r/g, '').split('\n').forEach((raw, i) => {
    const line = raw.replace(/\s+$/, '');
    if (line.startsWith('# ') || line.startsWith('#') && !line.startsWith('##')) return;
    if (line.startsWith('## Modul:')) { m = { id: '', t: line.slice(9).trim(), popis: '', lekce: [], q: [] }; mods.push(m); q = null; return; }
    if (!m) return;
    const meta = line.match(/^@(\w+)\s*(.*)$/);
    if (meta) { if (meta[1] === 'id') m.id = meta[2].trim(); else if (meta[1] === 'popis') m.popis = meta[2].trim(); else if (meta[1] === 'lekce') m.lekce = list(meta[2]); else fail('akademie.md', i + 1, 'neznámé meta'); return; }
    if (line.startsWith('? ')) { q = { q: line.slice(2).trim(), o: [], a: -1, e: '' }; m.q.push(q); return; }
    if (q && (line.startsWith('- ') || line.startsWith('+ '))) { if (line[0] === '+') q.a = q.o.length; q.o.push(line.slice(2).trim()); return; }
    if (q && line.startsWith('= ')) { q.e = line.slice(2).trim(); return; }
  });
  for (const mm of mods) for (const qq of mm.q) if (qq.a < 0) throw new Error('otázka bez správné odpovědi: ' + qq.q);
  return mods;
}

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function buildKB() {
  const cats = [], entries = [];
  const kbDir = path.join(CONTENT, 'kb');
  for (const f of fs.readdirSync(kbDir).filter((f) => f.endsWith('.md')).sort()) {
    const file = path.join(kbDir, f);
    parseEntries(file, fs.readFileSync(file, 'utf8'), cats, entries);
  }
  for (const c of cats) { if (!c.id) throw new Error('kategorie bez @kat: ' + c.name); c.desc = c.desc.join(' '); }
  const ids = new Set();
  for (const e of entries) {
    if (!e.id) e.id = slug(e.t);
    if (ids.has(e.id)) throw new Error('duplicitní id ' + e.id);
    ids.add(e.id);
  }
  const glossary = parseItems('slovnik.md', fs.readFileSync(path.join(CONTENT, 'slovnik.md'), 'utf8'), 'g');
  glossary.forEach((g, i) => { g.id = 'g-' + slug(g.t).slice(0, 40) + '-' + i; });
  const contacts = parseItems('kontakty.md', fs.readFileSync(path.join(CONTENT, 'kontakty.md'), 'utf8'), 'c');
  contacts.forEach((c, i) => { c.id = 'k-' + slug(c.n).slice(0, 40) + '-' + i; });

  // kontrola odkazů [[id]] a @viz
  const problems = [];
  const linkRe = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
  const check = (where, txt) => { for (const m of txt.matchAll(linkRe)) if (!ids.has(m[1].trim()) && !m[1].startsWith('tel:')) problems.push(`${where}: [[${m[1]}]]`); };
  for (const e of entries) {
    for (const v of e.v) if (!ids.has(v)) problems.push(`${e.id}: @viz ${v}`);
    check(e.id, e.s + '\n' + e.intro + '\n' + e.sec.map((s) => s[1]).join('\n'));
    if (e.tree) for (const [nid, n] of Object.entries(e.tree.nodes)) {
      if (n.opts) for (const [, target] of n.opts) {
        const m = target.match(/^\[\[([^\]|]+)/);
        if (m) { if (!ids.has(m[1].trim())) problems.push(`${e.id}/${nid}: → ${target}`); }
        else if (!e.tree.nodes[target]) problems.push(`${e.id}/${nid}: → ${target} (uzel neexistuje)`);
      }
      if (n.body) { n.body = n.body.join('\n').trim(); check(e.id + '/' + nid, n.body); }
    }
  }
  for (const g of glossary) check(g.id, g.d);
  const akademie = parseAkademie(fs.readFileSync(path.join(CONTENT, 'akademie.md'), 'utf8'));
  for (const m of akademie) {
    for (const l of m.lekce) if (!ids.has(l)) problems.push(`akademie ${m.id}: lekce ${l}`);
    m.q.forEach((q, i) => { check(`akademie ${m.id}/${i + 1}`, q.e); q.id = `${m.id}-${i + 1}`; });
  }
  return {
    kb: { version: new Date().toISOString(), cats, entries, glossary, contacts, akademie },
    problems,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { kb, problems } = buildKB();
  const out = path.join(ROOT, 'dist');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'kb.json'), JSON.stringify(kb));
  const by = {};
  for (const e of kb.entries) by[e.y] = (by[e.y] || 0) + 1;
  console.log(`Kategorie ${kb.cats.length}, hesla ${kb.entries.length} ${JSON.stringify(by)}, slovník ${kb.glossary.length}, kontakty ${kb.contacts.length}, akademie ${kb.akademie.length} modulů / ${kb.akademie.reduce((a, m) => a + m.q.length, 0)} otázek`);
  console.log('Velikost', Math.round(fs.statSync(path.join(out, 'kb.json')).size / 1024), 'kB');
  if (problems.length) { console.log('PROBLÉMY:\n' + problems.join('\n')); process.exitCode = 1; }
}
