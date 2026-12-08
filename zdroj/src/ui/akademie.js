// Akademie: moduly s lekcemi z Příručky, testy (úspěch od 80 %), kartičky (Leitner), otázka dne.
import { html, useState, useData, Icon, Card, Empty, PageHead, Segmented, nav } from './h.js';
import { inline, Md } from './md.js';
import { useKB } from './prirucka.js';
import { entry } from '../kb/load.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { hashStr, shuffle, todayKey, addDays, toDateInput } from '../util.js';

const PASS = 0.8;
const BOX_DAYS = [0, 1, 2, 4, 8, 16];
const prog = () => store.single('progress') || {};
const ak = (mid) => (prog().akademie || {})[mid] || {};
async function patchAk(mid, patch) {
  const p = prog();
  await store.saveSingle('progress', { akademie: { ...(p.akademie || {}), [mid]: { ...((p.akademie || {})[mid] || {}), ...patch } } });
}
function allQuestions(kb) { return kb.akademie.flatMap((m) => m.q.map((q) => ({ ...q, mid: m.id }))); }

// ---------- otázka dne (na Dnes)
export function QuestionOfDay() {
  useData();
  const { kb } = useKB();
  const [pick, setPick] = useState(null);
  if (!kb) return null;
  const qs = allQuestions(kb);
  const q = qs[hashStr(todayKey()) % qs.length];
  const order = shuffle(q.o.map((_, i) => i), hashStr(q.id + todayKey()));
  const done = prog().qod && prog().qod.date === todayKey() ? prog().qod : null;
  const chosen = pick != null ? pick : done ? done.pick : null;
  const answer = async (i) => {
    if (chosen != null) return;
    setPick(i);
    await store.saveSingle('progress', { qod: { date: todayKey(), pick: i, ok: i === q.a }, streak: i === q.a ? (prog().streak || 0) + 1 : 0 });
  };
  return html`<${Card} title="Otázka dne" icon="cap" action=${html`<a class="btn sm ghost" href="#/akademie">Akademie</a>`}>
    <p class="q">${q.q}</p>
    <div class="opts">${order.map((i) => html`<button class=${'opt' + (chosen != null ? (i === q.a ? ' ok' : i === chosen ? ' bad' : '') : '')}
      disabled=${chosen != null} onClick=${() => answer(i)}>${q.o[i]}</button>`)}</div>
    ${chosen != null && html`<div class=${'explain ' + (chosen === q.a ? 'ok' : 'bad')}><b>${chosen === q.a ? 'Správně.' : 'Tentokrát ne.'}</b> ${inline(q.e)}</div>`}
  </${Card}>`;
}

// ---------- přehled
export function AkademiePage() {
  useData();
  const { kb, err } = useKB();
  if (!kb) return html`<div class="loading">${err || 'Načítám…'}</div>`;
  const p = prog();
  const passed = kb.akademie.filter((m) => (ak(m.id).best || 0) >= PASS).length;
  const due = (deck) => deckCards(kb, deck).filter((c) => isDue(c.id)).length;
  return html`<div class="page">
    <${PageHead} title="Akademie" sub="Učení po malých kouscích: lekce z Příručky, testy, kartičky a otázka dne." />
    <div class="stats">
      <div class="stat"><b>${passed}/${kb.akademie.length}</b><span>modulů splněno</span></div>
      <div class="stat"><b>${p.streak || 0}</b><span>správně v řadě (otázka dne)</span></div>
      <div class="stat"><b>${Object.keys(p.cards || {}).length}</b><span>kartiček v opakování</span></div>
    </div>
    <div class="row wrap gap-s mb">
      <a class="btn primary" href="#/akademie/test/mix"><${Icon} n="play" /> Rychlý trénink (10 otázek)</a>
      <a class="btn" href="#/akademie/karticky/situace"><${Icon} n="cards" /> Kartičky: Co dělat, když… <span class="count">${due('situace')}</span></a>
      <a class="btn" href="#/akademie/karticky/pojmy"><${Icon} n="cards" /> Kartičky: Pojmy <span class="count">${due('pojmy')}</span></a>
    </div>
    <div class="mod-grid">${kb.akademie.map((m) => {
      const a = ak(m.id), read = (a.read || []).length;
      const best = a.best != null ? Math.round(a.best * 100) : null;
      return html`<a class=${'mod' + (best != null && best >= PASS * 100 ? ' passed' : '')} href=${'#/akademie/m/' + m.id}>
        <b>${m.t}</b><span class="muted small">${m.popis}</span>
        <div class="bar"><i style=${`width:${Math.round(100 * read / Math.max(1, m.lekce.length))}%`} /></div>
        <span class="small">Lekce ${read}/${m.lekce.length} · Test ${best == null ? '—' : best + ' %'}${best != null && best >= PASS * 100 ? ' ✓' : ''}</span></a>`;
    })}</div>
  </div>`;
}

// ---------- modul
export function ModulePage({ id }) {
  useData();
  const { kb, err } = useKB();
  if (!kb) return html`<div class="loading">${err || 'Načítám…'}</div>`;
  const m = kb.akademie.find((x) => x.id === id);
  if (!m) return html`<${Empty} title="Modul nenalezen" />`;
  const a = ak(id), read = new Set(a.read || []);
  const open = async (lid) => { if (!read.has(lid)) await patchAk(id, { read: [...read, lid] }); nav('/prirucka/h/' + lid); };
  return html`<div class="page">
    <${PageHead} title=${m.t} sub=${m.popis} backTo="/akademie" />
    <${Card} title="Lekce" icon="book">
      <ol class="lessons">${m.lekce.map((lid) => { const e = entry(lid); return e && html`<li class=${read.has(lid) ? 'read' : ''}>
        <button class="link" onClick=${() => open(lid)}>${e.t}</button><span class="muted small"> ${e.s.slice(0, 110)}${e.s.length > 110 ? '…' : ''}</span>
        ${read.has(lid) && html`<${Icon} n="check" s=${16} cls="okc" />`}</li>`; })}</ol>
    </${Card}>
    <${Card} title="Test" icon="cap">
      <p>${m.q.length} otázek ze situací z praxe. Splněno od ${PASS * 100} %. ${a.best != null ? `Nejlepší výsledek: ${Math.round(a.best * 100)} %.` : ''}</p>
      <a class="btn primary" href=${'#/akademie/test/' + id}><${Icon} n="play" /> Spustit test</a>
    </${Card}>
  </div>`;
}

// ---------- test
export function QuizPage({ id }) {
  const { kb, err } = useKB();
  const [state, setState] = useState(null);
  if (!kb) return html`<div class="loading">${err || 'Načítám…'}</div>`;
  const m = id === 'mix' ? { id: 'mix', t: 'Rychlý trénink', q: shuffle(allQuestions(kb)).slice(0, 10) } : kb.akademie.find((x) => x.id === id);
  if (!m) return html`<${Empty} title="Test nenalezen" />`;
  if (!state) { setState({ qs: shuffle(m.q).map((q) => ({ ...q, order: shuffle(q.o.map((_, i) => i)) })), i: 0, pick: null, score: 0, wrong: [] }); return null; }
  const st = state;
  const q = st.qs[st.i];
  const finished = st.i >= st.qs.length;
  const answer = (i) => { if (st.pick != null) return; const ok = i === q.a; setState({ ...st, pick: i, score: st.score + (ok ? 1 : 0), wrong: ok ? st.wrong : [...st.wrong, q] }); };
  const next = async () => {
    const ns = { ...st, i: st.i + 1, pick: null };
    if (ns.i >= st.qs.length && id !== 'mix') {
      const r = st.score / st.qs.length, a = ak(id);
      await patchAk(id, { best: Math.max(a.best || 0, r), attempts: (a.attempts || 0) + 1, lastAt: new Date().toISOString() });
      if (r >= PASS) toast('Modul splněn 🎉');
    }
    setState(ns);
  };
  if (finished) {
    const r = st.score / st.qs.length;
    return html`<div class="page"><${PageHead} title=${m.t} backTo=${id === 'mix' ? '/akademie' : '/akademie/m/' + id} />
      <${Card}><div class="result ${r >= PASS ? 'ok' : ''}"><b>${st.score} / ${st.qs.length}</b><span>${Math.round(r * 100)} % · ${r >= PASS ? 'Splněno' : 'Zkus to znovu, od 80 % je splněno'}</span></div>
        ${st.wrong.length > 0 && html`<h3>K zopakování</h3><ul class="review">${st.wrong.map((w) => html`<li><b>${w.q}</b><div>Správně: ${w.o[w.a]}</div><div class="muted">${inline(w.e)}</div></li>`)}</ul>`}
        <div class="row gap-s mt"><button class="btn primary" onClick=${() => setState(null)}>Znovu</button><a class="btn ghost" href="#/akademie">Zpět na Akademii</a></div></${Card}></div>`;
  }
  return html`<div class="page"><${PageHead} title=${m.t} sub=${`Otázka ${st.i + 1} z ${st.qs.length}`} backTo=${id === 'mix' ? '/akademie' : '/akademie/m/' + id} />
    <div class="bar mb"><i style=${`width:${Math.round(100 * st.i / st.qs.length)}%`} /></div>
    <${Card}><p class="q big">${q.q}</p>
      <div class="opts">${q.order.map((i) => html`<button class=${'opt' + (st.pick != null ? (i === q.a ? ' ok' : i === st.pick ? ' bad' : '') : '')} disabled=${st.pick != null} onClick=${() => answer(i)}>${q.o[i]}</button>`)}</div>
      ${st.pick != null && html`<div class=${'explain ' + (st.pick === q.a ? 'ok' : 'bad')}><b>${st.pick === q.a ? 'Správně.' : 'Tentokrát ne.'}</b> ${inline(q.e)}</div>
        <div class="row end mt"><button class="btn primary" onClick=${next}>${st.i + 1 < st.qs.length ? 'Další otázka' : 'Výsledek'} <${Icon} n="right" /></button></div>`}
    </${Card}></div>`;
}

// ---------- kartičky
function deckCards(kb, deck) {
  if (deck === 'pojmy') return kb.glossary.map((g) => ({ id: 'g:' + g.t, front: g.t, sub: g.syn.slice(0, 3).join(' · '), back: g.d }));
  return kb.entries.filter((e) => ['situace', 'strom'].includes(e.y) && e.p >= 1).map((e) => ({ id: 'e:' + e.id, front: e.t, sub: 'Co uděláš?', back: e.s, link: e.id, entry: e }));
}
function isDue(cid) { const c = (prog().cards || {})[cid]; return !c || c.due <= todayKey(); }
export function CardsPage({ deck }) {
  useData();
  const { kb, err } = useKB();
  const [flip, setFlip] = useState(false);
  const [session, setSession] = useState(null);
  if (!kb) return html`<div class="loading">${err || 'Načítám…'}</div>`;
  const all = deckCards(kb, deck);
  const cards = prog().cards || {};
  const s = session || (() => {
    const seen = all.filter((c) => cards[c.id] && isDue(c.id));
    const fresh = shuffle(all.filter((c) => !cards[c.id])).slice(0, Math.max(0, 15 - seen.length));
    return { list: shuffle([...seen, ...fresh]).slice(0, 20), i: 0, known: 0 };
  })();
  if (!session) setSession(s);
  const c = s.list[s.i];
  const grade = async (ok) => {
    const prev = cards[c.id] || { b: 0 };
    const b = ok ? Math.min(prev.b + 1, 5) : 1;
    await store.saveSingle('progress', { cards: { ...cards, [c.id]: { b, due: toDateInput(addDays(new Date(), ok ? BOX_DAYS[b] : 1)) } } });
    setFlip(false); setSession({ ...s, i: s.i + 1, known: s.known + (ok ? 1 : 0) });
  };
  const title = deck === 'pojmy' ? 'Kartičky: Pojmy' : 'Kartičky: Co dělat, když…';
  if (!c) return html`<div class="page"><${PageHead} title=${title} backTo="/akademie" />
    <${Empty} icon="check" title="Pro dnešek hotovo">${s.list.length ? `Umíš ${s.known} z ${s.list.length}. ` : ''}Další kartičky přijdou podle toho, jak je umíš.</${Empty}>
    <div class="row gap-s"><button class="btn" onClick=${() => setSession({ list: shuffle(all).slice(0, 15), i: 0, known: 0 })}>Procvičit dalších 15</button><a class="btn ghost" href="#/akademie">Zpět</a></div></div>`;
  const steps = c.entry ? c.entry.sec.filter(([t]) => /^(hned|postup)/i.test(t)).map((x) => x[1]).join('\n') : '';
  return html`<div class="page"><${PageHead} title=${title} sub=${`${s.i + 1} / ${s.list.length}`} backTo="/akademie" />
    <div class=${'flash' + (flip ? ' flipped' : '')} onClick=${() => setFlip(true)} role="button" tabIndex="0">
      ${!flip ? html`<div class="front"><b>${c.front}</b><span class="muted">${c.sub}</span><span class="hint">Klepni pro odpověď</span></div>`
        : html`<div class="back"><b>${c.front}</b><p>${inline(c.back)}</p>${steps && html`<${Md} text=${steps} />`}
          ${c.link && html`<a class="btn sm ghost" href=${'#/prirucka/h/' + c.link} onClick=${(e) => e.stopPropagation()}>Celý postup</a>`}</div>`}
    </div>
    ${flip && html`<div class="row gap-s center mt"><button class="btn" onClick=${() => grade(false)}>Ještě ne</button><button class="btn primary" onClick=${() => grade(true)}>Umím</button></div>`}
  </div>`;
}
