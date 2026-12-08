// Příručka: vyhledávání, krize, kategorie, kroky cesty pacienta, hesla, průvodce krok za krokem, rozcestníky, slovník, kontakty.
import { html, useState, useEffect, useMemo, useRef, useData, Icon, nav, back, Modal, Empty, Segmented, PageHead } from './h.js';
import { Md, inline, Num } from './md.js';
import {
  loadKB, getKB, entry, catOf, search, stepsOf, sayOf, dontOf, STEPS, CRISIS, AREA_LABEL,
} from '../kb/load.js';
import { snippet, fold } from '../kb/search.js';
import { TYPE_LABEL } from '../kb/docs.js';
import { telHref } from '../kb/numbers.js';
import * as store from '../store.js';
import { meta } from '../db.js';
import { toast } from '../engine.js';
import { debounce } from '../util.js';
import { NoteEditor } from './zapisnik.js';

export function useKB() {
  const [kb, setKb] = useState(getKB());
  const [err, setErr] = useState(null);
  useEffect(() => { if (!kb) loadKB().then(setKb).catch((e) => setErr(e.message)); }, []);
  return { kb, err };
}
function Loading({ err }) {
  return err ? html`<${Empty} icon="alert" title="Příručku se nepodařilo načíst">${err}. Zkus obnovit stránku, až budeš online.</${Empty}>`
    : html`<div class="loading">Načítám příručku…</div>`;
}
const URG = ['', '', 'Pilné', 'Akutní'];
const urgCls = (p) => (p >= 3 ? 'u3' : p === 2 ? 'u2' : '');

function progress() { return store.single('progress') || {}; }
function isFav(id) { return (progress().fav || []).includes(id); }
async function toggleFav(id) {
  const p = progress();
  const fav = new Set(p.fav || []);
  if (fav.has(id)) fav.delete(id); else fav.add(id);
  await store.saveSingle('progress', { fav: [...fav] });
}
async function pushRecent(id) {
  const r = ((await meta.get('kbRecent')) || []).filter((x) => x !== id);
  r.unshift(id);
  await meta.set('kbRecent', r.slice(0, 8));
}

// ---------- karta výsledku / hesla
export function EntryCard({ e, q, compact = false }) {
  if (!e) return null;
  const cat = catOf(e.c);
  return html`<a class=${'kb-card ' + urgCls(e.p)} href=${'#/prirucka/h/' + e.id}>
    <div class="kb-card-top">
      <span class=${'type t-' + e.y}>${TYPE_LABEL[e.y] || e.y}</span>
      ${e.p >= 2 && html`<span class=${'urg ' + urgCls(e.p)}>${URG[e.p]}</span>`}
      ${!compact && cat && html`<span class="muted small">${cat.name}</span>`}
    </div>
    <div class="kb-card-title">${e.t}</div>
    ${!compact && html`<div class="kb-card-sum">${q ? snippet(e.s + ' ' + e.sec.map((s) => s[1]).join(' '), q, 160) : e.s}</div>`}
  </a>`;
}

function ResultRow({ r, q }) {
  const d = r.doc;
  if (d.kind === 'pojem') {
    const g = getKB().glossary.find((x) => x.id === d.key);
    return html`<a class="kb-card" href=${'#/prirucka/slovnik?q=' + encodeURIComponent(g.t)}>
      <div class="kb-card-top"><span class="type t-pojem">Slovník</span></div>
      <div class="kb-card-title">${g.t}${g.syn.length ? html`<span class="muted small"> · ${g.syn.slice(0, 4).join(', ')}</span>` : ''}</div>
      <div class="kb-card-sum">${g.d}</div></a>`;
  }
  if (d.kind === 'kontakt') {
    const c = getKB().contacts.find((x) => x.id === d.key);
    return html`<div class="kb-card">
      <div class="kb-card-top"><span class="type t-kontakt">Kontakt</span>${c.kdy && html`<span class="muted small">${c.kdy}</span>`}</div>
      <div class="kb-card-title">${c.n}</div><div class="kb-card-sum">${c.d}</div>
      <div class="row wrap gap-s mt-s">${c.tel.map((t) => html`<a class="num" href=${telHref(t)}><${Icon} n="phone" s=${14} />${t}</a>`)}
        ${c.web && html`<a class="btn sm ghost" href=${c.web} target="_blank" rel="noopener">Web</a>`}</div></div>`;
  }
  if (d.kind === 'poznamka') {
    return html`<a class="kb-card own" href=${'#/prirucka/h/' + d.target}>
      <div class="kb-card-top"><span class="type t-poznamka">Moje poznámka</span></div>
      <div class="kb-card-title">${entry(d.target).t}</div><div class="kb-card-sum">${snippet(d.text, q, 140)}</div></a>`;
  }
  return html`<${EntryCard} e=${entry(d.key)} q=${q} />`;
}

// ---------- domovská stránka Příručky + vyhledávání
export function PriruckaHome({ params }) {
  useData();
  const { kb, err } = useKB();
  const [q, setQ] = useState(params.q || '');
  const [typ, setTyp] = useState('vse');
  const [recent, setRecent] = useState([]);
  const inp = useRef(null);
  useEffect(() => { meta.get('kbRecent').then((r) => setRecent(r || [])); if (matchMedia('(min-width: 900px)').matches) inp.current && inp.current.focus(); }, []);
  const syncHash = useMemo(() => debounce((v) => history.replaceState(null, '', '#/prirucka' + (v ? '?q=' + encodeURIComponent(v) : '')), 400), []);
  if (!kb) return html`<${Loading} err=${err} />`;
  const results = q.trim() ? search(q, { limit: 80 }) : [];
  const groups = { vse: results.length };
  for (const r of results) { const k = ['situace', 'strom'].includes(r.doc.kind) ? 'situace' : r.doc.kind === 'pojem' ? 'pojem' : r.doc.kind === 'kontakt' ? 'kontakt' : 'navod'; r.g = k; groups[k] = (groups[k] || 0) + 1; }
  const shown = typ === 'vse' ? results : results.filter((r) => r.g === typ);
  const counts = {};
  for (const e of kb.entries) counts[e.c] = (counts[e.c] || 0) + 1;
  const ask = (v) => { setQ(v); syncHash(v); };
  return html`<div class="page">
    <div class="kb-hero">
      <h1>Příručka</h1>
      <p class="sub">Co dělat, když… Funguje i bez internetu. Piš klidně bez diakritiky.</p>
      <div class="search-box">
        <${Icon} n="search" />
        <input ref=${inp} type="search" placeholder="Co se děje? Např. pacient nepřišel, agresivní příbuzný, chybí histologie…"
          value=${q} onInput=${(e) => ask(e.target.value)} aria-label="Hledat v příručce" />
        ${q && html`<button class="icon-btn" onClick=${() => ask('')} aria-label="Vymazat"><${Icon} n="x" s=${18} /></button>`}
      </div>
    </div>
    ${q.trim() ? html`
      <div class="row wrap gap-s mb">
        <${Segmented} small value=${typ} onChange=${setTyp} options=${[['vse', `Vše ${groups.vse || 0}`], ['situace', `Co dělat ${groups.situace || 0}`],
          ['navod', `Návody a právo ${groups.navod || 0}`], ['pojem', `Slovník ${groups.pojem || 0}`], ['kontakt', `Kontakty ${groups.kontakt || 0}`]]} />
      </div>
      ${shown.length ? html`<div class="kb-list">${shown.map((r) => html`<${ResultRow} key=${r.doc.key} r=${r} q=${q} />`)}</div>`
        : html`<${Empty} icon="search" title="Nic jsem nenašla">Zkus jiné slovo nebo obecnější popis. Pomůže i <a href="#/prirucka/h/kam-s-tim">rozcestník Komu to patří?</a></${Empty}>`}`
    : html`
      <section class="block">
        <div class="block-head"><h2 class="red"><${Icon} n="sos" /> Krize – teď hned</h2></div>
        <div class="crisis-grid">${CRISIS.map((id) => { const e = entry(id); return e && html`<a class="crisis" href=${'#/prirucka/h/' + id}>${e.t.replace('Rozcestník: ', '')}</a>`; })}</div>
        <div class="row wrap gap-s mt-s"><${Num} k="155" /><${Num} k="112" /><${Num} k="158" /><${Num} k="kpr" /><${Num} k="ostraha" /><${Num} k="116 123" /></div>
      </section>
      <section class="block">
        <div class="block-head"><h2><${Icon} n="route" /> Kde v procesu jsi?</h2><span class="muted small">Nápověda podle kroku cesty pacienta</span></div>
        <div class="steps-strip">${STEPS.map(([id, t, sub], i) => html`<a class="step-chip" href=${'#/prirucka/c/' + id}><span class="n">${i + 1}</span><b>${t}</b><span>${sub}</span></a>`)}</div>
      </section>
      ${recent.length > 0 && html`<section class="block"><div class="block-head"><h2>Naposledy otevřené</h2></div>
        <div class="kb-list compact">${recent.map((id) => entry(id) && html`<${EntryCard} key=${id} e=${entry(id)} compact />`)}</div></section>`}
      <section class="block">
        <div class="block-head"><h2><${Icon} n="layers" /> Témata</h2></div>
        <div class="cat-grid">${kb.cats.map((c) => html`<a class="cat" href=${'#/prirucka/k/' + c.id}><b>${c.name}</b><span>${c.desc}</span><em>${counts[c.id] || 0}</em></a>`)}</div>
      </section>
      <section class="block">
        <div class="cat-grid three">
          <a class="cat alt" href="#/prirucka/slovnik"><b>Slovník</b><span>Zkratky a pojmy ze zpráv a z onkoboardu.</span><em>${kb.glossary.length}</em></a>
          <a class="cat alt" href="#/prirucka/kontakty"><b>Linky a organizace</b><span>Krizové linky, pacientské organizace, úřady, pojišťovny.</span><em>${kb.contacts.length}</em></a>
          <a class="cat alt" href="#/prirucka/oblibene"><b>Oblíbené a moje poznámky</b><span>Co sis uložila a co sis k postupům připsala.</span><em>${(progress().fav || []).length + store.all('kbnote').filter((n) => n.text).length}</em></a>
        </div>
      </section>
      <p class="muted small center">Orientační pomůcka pro koordinátorku. Vnitřní předpisy FN Motol a pokyny lékaře mají vždy přednost.</p>`}
  </div>`;
}

// ---------- kategorie
export function CategoryPage({ id }) {
  const { kb, err } = useKB();
  const [typ, setTyp] = useState('vse');
  const [area, setArea] = useState('vse');
  if (!kb) return html`<${Loading} err=${err} />`;
  const c = catOf(id);
  if (!c) return html`<${Empty} title="Téma neexistuje" />`;
  let list = kb.entries.filter((e) => e.c === id);
  const hasArea = list.some((e) => !e.o.includes('vse'));
  if (typ !== 'vse') list = list.filter((e) => (typ === 'situace' ? ['situace', 'strom', 'krok'].includes(e.y) : !['situace', 'strom', 'krok'].includes(e.y)));
  if (area !== 'vse') list = list.filter((e) => e.o.includes(area) || e.o.includes('vse'));
  list.sort((a, b) => (b.y === 'strom') - (a.y === 'strom') || b.p - a.p || a.t.localeCompare(b.t, 'cs'));
  return html`<div class="page">
    <${PageHead} title=${c.name} sub=${c.desc} backTo="/prirucka" />
    <div class="row wrap gap-s mb">
      <${Segmented} small value=${typ} onChange=${setTyp} options=${[['vse', 'Vše'], ['situace', 'Co dělat'], ['navod', 'Návody']]} />
      ${hasArea && html`<${Segmented} small value=${area} onChange=${setArea} options=${Object.entries(AREA_LABEL)} />`}
    </div>
    <div class="kb-list">${list.map((e) => html`<${EntryCard} key=${e.id} e=${e} />`)}</div>
  </div>`;
}

// ---------- krok cesty pacienta
export function StepPage({ id }) {
  const { kb, err } = useKB();
  const [area, setArea] = useState('vse');
  if (!kb) return html`<${Loading} err=${err} />`;
  const meta0 = STEPS.find((s) => s[0] === id);
  const k = kb.entries.find((e) => e.y === 'krok' && e.k.includes(id));
  let list = kb.entries.filter((e) => e.y !== 'krok' && e.k.includes(id));
  if (area !== 'vse') list = list.filter((e) => e.o.includes(area) || e.o.includes('vse'));
  list.sort((a, b) => b.p - a.p || a.t.localeCompare(b.t, 'cs'));
  const idx = STEPS.findIndex((s) => s[0] === id);
  return html`<div class="page">
    <${PageHead} title=${meta0 ? meta0[1] + ' – ' + meta0[2] : 'Krok'} sub="Nápověda pro tento krok cesty pacienta" backTo="/prirucka" />
    <div class="steps-strip mini mb">${STEPS.map(([sid, t], i) => html`<a class=${'step-chip' + (sid === id ? ' on' : '')} href=${'#/prirucka/c/' + sid}><span class="n">${i + 1}</span><b>${t}</b></a>`)}</div>
    ${k && html`<section class="card"><h2 class="mt0">${k.t}</h2><p class="lead">${k.s}</p>${k.sec.map(([t, md]) => html`<div class="sec"><h3>${t}</h3><${Md} text=${md} /></div>`)}</section>`}
    <div class="row between mt mb"><h2 class="mt0">Co se v tomto kroku může stát</h2>
      <${Segmented} small value=${area} onChange=${setArea} options=${Object.entries(AREA_LABEL)} /></div>
    <div class="kb-list">${list.map((e) => html`<${EntryCard} key=${e.id} e=${e} />`)}</div>
    <div class="row between mt">
      ${idx > 0 ? html`<a class="btn ghost" href=${'#/prirucka/c/' + STEPS[idx - 1][0]}><${Icon} n="left" /> ${STEPS[idx - 1][1]}</a>` : html`<span />`}
      ${idx < STEPS.length - 1 && html`<a class="btn ghost" href=${'#/prirucka/c/' + STEPS[idx + 1][0]}>${STEPS[idx + 1][1]} <${Icon} n="right" /></a>`}
    </div>
  </div>`;
}

// ---------- heslo
export function EntryPage({ id }) {
  useData();
  const { kb, err } = useKB();
  const [stepMode, setStepMode] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [zap, setZap] = useState(false);
  useEffect(() => { if (kb && entry(id)) pushRecent(id); window.scrollTo(0, 0); }, [id, kb]);
  if (!kb) return html`<${Loading} err=${err} />`;
  const e = entry(id);
  if (!e) return html`<div class="page"><${PageHead} title="Heslo nenalezeno" backTo="/prirucka" /></div>`;
  const cat = catOf(e.c);
  const steps = stepsOf(e);
  const own = store.all('kbnote').find((n) => n.entryId === id);
  const fav = isFav(id);
  const related = e.v.map(entry).filter(Boolean);
  const backlinks = kb.entries.filter((x) => x.v.includes(id) && !e.v.includes(x.id)).slice(0, 6);
  return html`<div class=${'page entry ' + urgCls(e.p)}>
    <div class="entry-top">
      <button class="icon-btn" onClick=${() => back('/prirucka')} aria-label="Zpět"><${Icon} n="left" /></button>
      ${cat && html`<a class="crumb" href=${'#/prirucka/k/' + cat.id}>${cat.name}</a>`}
      <span class="grow" />
      <button class=${'icon-btn' + (fav ? ' fav' : '')} title=${fav ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'} onClick=${() => toggleFav(id)}><${Icon} n="star" fill=${fav} /></button>
    </div>
    <div class="row wrap gap-s"><span class=${'type t-' + e.y}>${TYPE_LABEL[e.y]}</span>
      ${e.p >= 2 && html`<span class=${'urg ' + urgCls(e.p)}>${URG[e.p]}</span>`}
      ${e.o.filter((o) => o !== 'vse').map((o) => html`<span class="chip">${AREA_LABEL[o]}</span>`)}
      ${e.k.filter((k) => k !== 'kdykoli').map((k) => { const s = STEPS.find((x) => x[0] === k); return s && html`<a class="chip link" href=${'#/prirucka/c/' + k}>${s[1]}</a>`; })}</div>
    <h1 class="entry-title">${e.t}</h1>
    ${e.s && html`<p class="lead">${inline(e.s)}</p>`}
    <div class="row wrap gap-s mb">
      ${steps.length > 1 && e.y !== 'strom' && html`<button class="btn primary" onClick=${() => setStepMode(true)}><${Icon} n="play" /> Krok za krokem</button>`}
      <button class="btn" onClick=${() => setZap(true)}><${Icon} n="note" /> Do zápisníku</button>
      <button class="btn ghost" onClick=${() => setNoteOpen(!noteOpen)}><${Icon} n="edit" /> ${own && own.text ? 'Moje poznámka' : 'Připsat místní postup'}</button>
    </div>
    ${(noteOpen || (own && own.text)) && html`<${OwnNote} id=${id} own=${own} open=${noteOpen} onClose=${() => setNoteOpen(false)} />`}
    ${e.intro && html`<${Md} text=${e.intro} />`}
    ${e.tree && html`<${TreeRunner} e=${e} />`}
    ${e.sec.map(([t, md]) => html`<section class=${'sec sec-' + fold(t).replace(/[^a-z]/g, '')}>
      <h2>${t}</h2><${Md} text=${md} check=${/^(hned|postup)/i.test(t)} /></section>`)}
    ${related.length > 0 && html`<section class="sec"><h2>Souvisí</h2><div class="kb-list compact">${related.map((r) => html`<${EntryCard} key=${r.id} e=${r} compact />`)}</div></section>`}
    ${backlinks.length > 0 && html`<section class="sec"><h2>Odkazuje sem</h2><div class="kb-list compact">${backlinks.map((r) => html`<${EntryCard} key=${r.id} e=${r} compact />`)}</div></section>`}
    ${e.z.length > 0 && html`<p class="muted small">Zdroj: ${e.z.map((z, i) => html`${i ? ' · ' : ''}${/^https?:/.test(z) ? html`<a href=${z} target="_blank" rel="noopener">${z.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}</a>` : z}`)}</p>`}
    ${stepMode && html`<${StepMode} e=${e} steps=${steps} onClose=${() => setStepMode(false)} />`}
    ${zap && html`<${NoteEditor} note=${{ kind: 'Úkol', title: e.t, text: 'Postup: #/prirucka/h/' + e.id }} onClose=${() => setZap(false)} />`}
  </div>`;
}

function OwnNote({ id, own, open, onClose }) {
  const [text, setText] = useState(own ? own.text : '');
  const [edit, setEdit] = useState(open && !(own && own.text));
  const save = async () => {
    await store.save({ ...(own || { type: 'kbnote', entryId: id }), text: text.trim() });
    setEdit(false); onClose(); toast('Poznámka uložená');
  };
  if (!edit && own && own.text) {
    return html`<div class="own-note"><div class="row between"><b><${Icon} n="edit" s=${16} /> Moje poznámka (místní postup)</b>
      <button class="btn sm ghost" onClick=${() => setEdit(true)}>Upravit</button></div><${Md} text=${own.text} /></div>`;
  }
  return html`<div class="own-note edit">
    <label class="lbl">Moje poznámka – jak to chodí u nás (čísla, jména rolí, místa)</label>
    <textarea rows="4" value=${text} onInput=${(e) => setText(e.target.value)} placeholder="Např. Ostraha volá přes spojovatelku. Klíč od místnosti je u staniční sestry. Nepiš sem údaje o pacientech." />
    <div class="row gap-s mt-s"><button class="btn primary sm" onClick=${save}>Uložit</button><button class="btn sm ghost" onClick=${() => { setEdit(false); onClose(); }}>Zrušit</button></div>
  </div>`;
}

// ---------- průvodce krok za krokem
function StepMode({ e, steps, onClose }) {
  const [i, setI] = useState(0);
  const say = sayOf(e), dont = dontOf(e);
  const s = steps[i];
  const last = i === steps.length - 1;
  useEffect(() => {
    const k = (ev) => { if (ev.key === 'ArrowRight') setI((x) => Math.min(x + 1, steps.length - 1)); if (ev.key === 'ArrowLeft') setI((x) => Math.max(x - 1, 0)); };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, []);
  return html`<${Modal} title=${e.t} onClose=${onClose} wide>
    <div class="stepper">
      <div class="dots">${steps.map((_, j) => html`<span class=${j < i ? 'd done' : j === i ? 'd on' : 'd'} />`)}</div>
      <div class="muted small">${s.sec} · krok ${i + 1} z ${steps.length}</div>
      <div class="step-text">${inline(s.text)}</div>
      ${say && html`<details class="say" open><summary>Co říct</summary><${Md} text=${say} /></details>`}
      ${dont && html`<details class="dont"><summary>Nedělej</summary><${Md} text=${dont} /></details>`}
    </div>
    <div class="row between mt">
      <button class="btn ghost" disabled=${i === 0} onClick=${() => setI(i - 1)}><${Icon} n="left" /> Zpět</button>
      ${last ? html`<button class="btn primary" onClick=${onClose}><${Icon} n="check" /> Hotovo</button>`
        : html`<button class="btn primary" onClick=${() => setI(i + 1)}>Hotovo, další <${Icon} n="right" /></button>`}
    </div>
  </${Modal}>`;
}

// ---------- rozcestník
function TreeRunner({ e }) {
  const [path, setPath] = useState(['start']);
  const nodes = e.tree.nodes;
  const cur = nodes[path[path.length - 1]];
  const go = (target) => {
    const m = target.match(/^\[\[([^\]|]+)/);
    if (m) { nav('/prirucka/h/' + m[1].trim()); return; }
    setPath([...path, target]);
  };
  return html`<div class="tree">
    ${path.length > 1 && html`<div class="tree-path">${path.slice(0, -1).map((p, i) => nodes[p] && nodes[p].q && html`<button class="link" onClick=${() => setPath(path.slice(0, i + 1))}>${nodes[p].q.split('?')[0]}?</button>`)}</div>`}
    ${cur && cur.q && html`<div class="tree-q"><div class="q">${inline(cur.q)}</div>
      ${cur.note && html`<p class="muted">${cur.note}</p>`}
      <div class="tree-opts">${cur.opts.map(([label, target]) => html`<button class="tree-opt" onClick=${() => go(target)}>${label}<${Icon} n="right" s=${18} /></button>`)}</div></div>`}
    ${cur && cur.end && html`<div class="tree-end"><h3>${inline(cur.end)}</h3><${Md} text=${cur.body} check /></div>`}
    ${path.length > 1 && html`<div class="row gap-s mt-s"><button class="btn sm ghost" onClick=${() => setPath(path.slice(0, -1))}><${Icon} n="left" s=${16} /> O krok zpět</button>
      <button class="btn sm ghost" onClick=${() => setPath(['start'])}>Začít znovu</button></div>`}
  </div>`;
}

// ---------- slovník
export function GlossaryPage({ params }) {
  const { kb, err } = useKB();
  const [q, setQ] = useState(params.q || '');
  const [area, setArea] = useState('vse');
  const [open, setOpen] = useState(params.q ? 0 : -1);
  if (!kb) return html`<${Loading} err=${err} />`;
  const fq = fold(q.trim());
  let list = kb.glossary;
  if (area !== 'vse') list = list.filter((g) => g.o.includes(area));
  if (fq) {
    const scored = list.map((g) => {
      const t = fold(g.t), s = fold(g.syn.join(' ')), d = fold(g.d);
      const sc = t === fq ? 100 : t.startsWith(fq) ? 60 : t.includes(fq) ? 40 : s.includes(fq) ? 30 : d.includes(fq) ? 10 : 0;
      return [sc, g];
    }).filter(([sc]) => sc > 0).sort((a, b) => b[0] - a[0]);
    list = scored.map(([, g]) => g);
  } else list = [...list].sort((a, b) => a.t.localeCompare(b.t, 'cs'));
  return html`<div class="page">
    <${PageHead} title="Slovník" sub="Zjednodušená vysvětlení pro orientaci. Pacientům je vysvětluje lékař." backTo="/prirucka" />
    <div class="search-box mb"><${Icon} n="search" /><input type="search" value=${q} placeholder="Zkratka nebo pojem (např. HER2, st. p., TME)…" onInput=${(e) => { setQ(e.target.value); setOpen(-1); }} /></div>
    <${Segmented} small value=${area} onChange=${setArea} options=${Object.entries(AREA_LABEL)} />
    <dl class="gloss mt">${list.map((g, i) => html`<div class=${'g' + (open === i || fq ? ' open' : '')} key=${g.id}>
      <dt onClick=${() => setOpen(open === i ? -1 : i)}><b>${g.t}</b>${g.syn.length > 0 && html`<span class="muted small"> ${g.syn.join(' · ')}</span>`}</dt>
      <dd>${inline(g.d)}</dd></div>`)}</dl>
    ${list.length === 0 && html`<${Empty} title="Pojem nenalezen">Zkus ho najít v <a href=${'#/prirucka?q=' + encodeURIComponent(q)}>celé příručce</a>.</${Empty}>`}
  </div>`;
}

// ---------- kontakty
const KAT = { tisen: 'Tísňová volání', nemocnice: 'FN Motol (veřejná čísla)', krize: 'Krizová a psychická pomoc', onko: 'Onkologie a pacientské organizace',
  hospic: 'Hospic a konec života', socialni: 'Sociální a finanční pomoc', pojistovny: 'Zdravotní pojišťovny', urady: 'Úřady' };
export function ContactsPage() {
  const { kb, err } = useKB();
  const [q, setQ] = useState('');
  if (!kb) return html`<${Loading} err=${err} />`;
  const fq = fold(q.trim());
  const list = kb.contacts.filter((c) => !fq || fold([c.n, c.d, c.kw.join(' '), c.tel.join(' ')].join(' ')).includes(fq));
  const by = {};
  for (const c of list) (by[c.kat] = by[c.kat] || []).push(c);
  return html`<div class="page">
    <${PageHead} title="Linky a organizace" sub="Veřejně dostupná čísla, ověřeno 12/2026. Interní čísla si doplň v Nastavení." backTo="/prirucka" />
    <div class="search-box mb"><${Icon} n="search" /><input type="search" value=${q} placeholder="Hledat (krize, hospic, stomie, VZP…)" onInput=${(e) => setQ(e.target.value)} /></div>
    ${Object.keys(KAT).filter((k) => by[k]).map((k) => html`<section class="block"><div class="block-head"><h2>${KAT[k]}</h2></div>
      <div class="contact-grid">${by[k].map((c) => html`<div class="contact" key=${c.id}>
        <b>${c.n}</b>${c.kdy && html`<span class="muted small">${c.kdy}</span>`}
        <p>${c.d}</p>
        <div class="row wrap gap-s">${c.tel.map((t) => html`<a class="num" href=${telHref(t)}><${Icon} n="phone" s=${14} />${t}</a>`)}
          ${c.mail && html`<a class="btn sm ghost" href=${'mailto:' + c.mail}><${Icon} n="mail" s=${14} /> E-mail</a>`}
          ${c.web && html`<a class="btn sm ghost" href=${c.web} target="_blank" rel="noopener">Web</a>`}</div>
      </div>`)}</div></section>`)}
    <section class="block"><div class="block-head"><h2>Moje nemocniční čísla</h2></div>
      <p class="muted">Resuscitační tým, ostraha, lékař ve službě a další interní čísla si ulož v <a href="#/nastaveni/cisla">Nastavení → Důležitá čísla</a>. V postupech se pak ukážou jako tlačítko pro volání.</p></section>
  </div>`;
}

// ---------- oblíbené a moje poznámky
export function FavoritesPage() {
  useData();
  const { kb, err } = useKB();
  if (!kb) return html`<${Loading} err=${err} />`;
  const fav = (progress().fav || []).map(entry).filter(Boolean);
  const notes = store.all('kbnote').filter((n) => n.text && entry(n.entryId));
  return html`<div class="page">
    <${PageHead} title="Oblíbené a moje poznámky" backTo="/prirucka" />
    <h2>Oblíbené</h2>
    ${fav.length ? html`<div class="kb-list compact">${fav.map((e) => html`<${EntryCard} key=${e.id} e=${e} compact />`)}</div>`
      : html`<p class="muted">Hvězdičkou u postupu si ho uložíš sem.</p>`}
    <h2 class="mt">Moje poznámky k postupům</h2>
    ${notes.length ? html`<div class="kb-list">${notes.map((n) => html`<a class="kb-card own" href=${'#/prirucka/h/' + n.entryId}>
      <div class="kb-card-title">${entry(n.entryId).t}</div><div class="kb-card-sum">${n.text.slice(0, 200)}</div></a>`)}</div>`
      : html`<p class="muted">U každého postupu si můžeš připsat, jak to chodí u vás (Připsat místní postup).</p>`}
  </div>`;
}

// ---------- rychlý panel SOS
export function SosSheet({ onClose }) {
  const { kb } = useKB();
  return html`<${Modal} title="Krize – teď hned" onClose=${onClose}>
    <div class="row wrap gap-s mb"><${Num} k="155" /><${Num} k="112" /><${Num} k="158" /><${Num} k="150" /><${Num} k="kpr" /><${Num} k="ostraha" /><${Num} k="116 123" /></div>
    ${kb ? html`<div class="crisis-grid">${CRISIS.map((id) => { const e = entry(id); return e && html`<a class="crisis" href=${'#/prirucka/h/' + id} onClick=${onClose}>${e.t.replace('Rozcestník: ', '')}</a>`; })}</div>`
      : html`<div class="loading">Načítám…</div>`}
    <p class="muted small mt">V budově volej resuscitační tým, venku nebo když nevíš číslo 155. Nejdřív bezpečí tvoje.</p>
  </${Modal}>`;
}
