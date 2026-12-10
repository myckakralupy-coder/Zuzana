// Adresář lékařů, sester a pracovišť (z Excelu + vlastní). Žádní pacienti.
// Spolupráce: stav (Zatím ne → Začínáme → Spolupracujeme → Spojenec), čím a kdy se ozvat, styl zpráv, poznámka.
// Pravidlo: jen to, co by si ten člověk mohl klidně přečíst – žádné hodnocení povahy ani nálady.
import { html, useState, useData, Icon, Modal, Empty, Field, PageHead, Segmented, Card } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { telHref, lineToPhone } from '../kb/numbers.js';
import { fold } from '../kb/search.js';
import { addDays, nowISO } from '../util.js';

const FIELDS = [['name', 'Jméno / název'], ['role', 'Role'], ['workplace', 'Pracoviště'], ['line', 'Linka / telefon'], ['workMobile', 'Služební mobil'],
  ['mobile', 'Mobil'], ['email', 'E-mail'], ['howTo', 'Jak objednat'], ['hours', 'Dny a časy'], ['note', 'Poznámka']];

export const STAGES = [['', 'Zatím ne'], ['zaciname', 'Začínáme'], ['spolupracujeme', 'Spolupracujeme'], ['spojenec', 'Spojenec']];
export const STAGE_LABEL = Object.fromEntries(STAGES);
export const STAGE_TIP = {
  '': ['Až budeš mít výsledek od kolegy, nabídni jednu konkrétní pomoc.', 'predstaveni-lekari'],
  zaciname: ['Domluv jednu „rychlou výhru“ a spolehlivě ji dotáhni.', 'rychle-vyhry'],
  spolupracujeme: ['Uzavírej smyčky („Hotovo“) a poděkuj v měsíčním shrnutí.', 'ukazat-prinos'],
  spojenec: ['Požádej o představení kolegům nebo o podporu na poradě.', 'spojenci'],
};
export const CHANNELS = [['', '—'], ['sms', 'SMS'], ['email', 'E-mail'], ['osobne', 'Osobně'], ['telefon', 'Telefon']];
export const CHANNEL_LABEL = Object.fromEntries(CHANNELS);
export const STYLES = [['', '—'], ['kratce', 'Stručně, ano/ne'], ['detail', 'S podrobnostmi']];
export const STYLE_LABEL = Object.fromEntries(STYLES);
const WHEN_CHIPS = ['po 14:00', 'ráno před vizitou', 'po ambulanci', 'ne na sále', 'ne při vizitě'];
const CH_ICON = { sms: 'chat', email: 'mail', osobne: 'user', telefon: 'phone' };

const isWorking = (s) => s === 'spolupracujeme' || s === 'spojenec';
/** Stav spolupráce k danému datu (podle historie změn). */
export function stageAt(c, date) {
  const t = date.getTime();
  let s = '';
  for (const e of c.stageLog || []) if (new Date(e.at).getTime() <= t) s = e.s;
  return s;
}
/** Lidé, u kterých sleduješ spolupráci: všichni lékaři + kdokoli s vyplněným stavem. */
export const collabPeople = () => store.all('contact').filter((c) => c.role === 'Lékař' || c.stage);
export function collabStats(at = new Date()) {
  const people = collabPeople();
  const by = { '': 0, zaciname: 0, spolupracujeme: 0, spojenec: 0 };
  for (const c of people) { const k = c.stage || ''; if (k in by) by[k] += 1; }
  const workingAt = (d) => people.filter((c) => isWorking(stageAt(c, d))).length;
  return { total: people.length, by, working: by.spolupracujeme + by.spojenec, allies: by.spojenec, monthAgo: workingAt(addDays(at, -30)), workingAt };
}
export function StageChip({ s, small = true }) {
  return html`<span class=${'chip stage st-' + (s || 'nic') + (small ? '' : ' big')}><i />${STAGE_LABEL[s || '']}</span>`;
}
/** Řádek s preferencemi (čím, kdy, styl) – používá i Šablony. */
export function PrefLine({ c }) {
  if (!c.channel && !c.when && !c.style) return null;
  return html`<div class="pref-line">
    ${c.channel && html`<span><${Icon} n=${CH_ICON[c.channel] || 'chat'} s=${13} /> ${CHANNEL_LABEL[c.channel]}</span>`}
    ${c.when && html`<span><${Icon} n="clock" s=${13} /> ${c.when}</span>`}
    ${c.style && html`<span><${Icon} n="note" s=${13} /> ${STYLE_LABEL[c.style]}</span>`}
  </div>`;
}

function Phone({ v }) { return v ? html`<a class="num" href=${telHref(v)}><${Icon} n="phone" s=${14} />${lineToPhone(v)}</a>` : null; }

function CollabOverview({ stage, setStage }) {
  const st = collabStats();
  if (!st.total) return null;
  const diff = st.working - st.monthAgo;
  return html`<${Card} title="Spolupráce" icon="users" cls="collab-card">
    <div class="stage-strip">${STAGES.map(([k, l]) => html`<button type="button" class=${'stage-btn st-' + (k || 'nic') + (stage === k ? ' on' : '')} aria-pressed=${stage === k}
        onClick=${() => setStage(stage === k ? null : k)}><b>${st.by[k]}</b><span><i />${l}</span></button>`)}</div>
    <p class="small mt-s">${st.working ? html`${st.working >= 2 && st.working <= 4 ? 'Spolupracují' : 'Spolupracuje'} s tebou <b>${st.working}</b> ${st.working === 1 ? 'člověk' : st.working < 5 ? 'lidé' : 'lidí'}${st.allies ? html`, z toho ${st.allies} ${st.allies === 1 ? 'spojenec' : 'spojenci'}` : ''}.${diff > 0 ? html` Před měsícem ${st.monthAgo} – <b>+${diff}</b>.` : ''}`
      : 'Zatím nikdo nemá stav „Spolupracujeme“. Začni u jednoho otevřeného lékaře.'}
      <a href="#/prirucka/h/prace-navic"> Jak na to</a></p>
  </${Card}>`;
}

export function AdresarPage() {
  useData();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('vse');
  const [stage, setStage] = useState(null);
  const [edit, setEdit] = useState(null);
  const all = store.all('contact').sort((a, b) => (a.name || '').localeCompare(b.name || '', 'cs'));
  const roles = [...new Set(all.map((c) => c.role).filter(Boolean))].slice(0, 6);
  const fq = fold(q.trim());
  const people = new Set(collabPeople().map((c) => c.id));
  const list = all.filter((c) => (role === 'vse' || c.role === role)
    && (stage == null || (people.has(c.id) && (c.stage || '') === stage))
    && (!fq || fold([...FIELDS.map(([k]) => c[k] || ''), c.collab || '', c.when || ''].join(' ')).includes(fq)));
  return html`<div class="page">
    <${PageHead} title="Adresář" sub="Lékaři, sestry a pracoviště. Načítá se z Excelu, vlastní kontakty můžeš přidat."
      actions=${html`<button class="btn primary" onClick=${() => setEdit({})}><${Icon} n="plus" /> Přidat</button>`} />
    <${CollabOverview} stage=${stage} setStage=${setStage} />
    <div class="row wrap gap-s mb">
      <div class="search-box small grow"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Hledat jméno, pracoviště, CT, MR…" /></div>
      ${roles.length > 1 && html`<${Segmented} small value=${role} onChange=${setRole} options=${[['vse', 'Vše'], ...roles.map((r) => [r, r])]} />`}
    </div>
    ${stage != null && html`<p class="small mb">Jen stav „${STAGE_LABEL[stage]}“ · <button class="link" onClick=${() => setStage(null)}>zobrazit všechny</button></p>`}
    ${list.length ? html`<div class="contact-grid">${list.map((c) => html`<div class="contact" key=${c.id}>
      <div class="row between"><b>${c.name}</b><button class="icon-btn" onClick=${() => setEdit(c)} aria-label="Upravit"><${Icon} n="edit" s=${16} /></button></div>
      <span class="muted small">${[c.role, c.workplace].filter(Boolean).join(' · ')}${c.source === 'excel' ? ' · z Excelu' : ''}</span>
      ${people.has(c.id) && html`<div class="mt-s"><${StageChip} s=${c.stage} /></div>`}
      <${PrefLine} c=${c} />
      ${c.howTo && html`<p class="small">${c.howTo}</p>`}${c.hours && html`<p class="small muted">${c.hours}</p>`}
      ${c.collab && html`<p class="small collab" title="Jak spolupracovat"><${Icon} n="chat" s=${14} /> ${c.collab}</p>`}
      <div class="row wrap gap-s"><${Phone} v=${c.line} /><${Phone} v=${c.workMobile} /><${Phone} v=${c.mobile} />
        ${c.email && html`<a class="btn sm ghost" href=${'mailto:' + c.email}><${Icon} n="mail" s=${14} /> E-mail</a>`}</div>
    </div>`)}</div>` : html`<${Empty} icon="users" title=${all.length ? 'Nic nenalezeno' : 'Adresář je prázdný'}>${all.length ? '' : html`Načti Excel (list Adresář) v sekci <a href="#/excel">Excel</a>, nebo přidej kontakt.`}</${Empty}>`}
    ${edit && html`<${ContactEditor} c=${edit} onClose=${() => setEdit(null)} />`}
  </div>`;
}

export function ContactEditor({ c, onClose }) {
  const [v, setV] = useState({ ...c });
  const set = (patch) => setV({ ...v, ...patch });
  const save = async () => {
    if (!(v.name || '').trim()) { toast('Vyplň jméno', 'warn'); return; }
    const rec = { ...v, type: 'contact', source: v.source || 'own' };
    if ((v.stage || '') !== (c.stage || '')) rec.stageLog = [...(c.stageLog || []), { s: v.stage || '', at: nowISO() }];
    await store.save(rec); toast('Uloženo'); onClose();
  };
  const addWhen = (w) => set({ when: v.when ? (v.when.includes(w) ? v.when : v.when + ', ' + w) : w });
  const tip = STAGE_TIP[v.stage || ''];
  return html`<${Modal} title=${c.id ? 'Upravit kontakt' : 'Nový kontakt'} onClose=${onClose}
    footer=${html`${c.id && html`<button type="button" class="btn ghost danger" onClick=${async () => { if (confirm('Smazat kontakt?')) { await store.remove(c.id); onClose(); } }}><${Icon} n="trash" s=${16} /></button>`}
      <span class="grow" /><button type="button" class="btn ghost" onClick=${onClose}>Zrušit</button><button type="button" class="btn primary" onClick=${save}>Uložit</button>`}>
    <section class="collab-edit">
      <h4>Spolupráce</h4>
      <div class="field"><span class="lbl">Stav spolupráce</span><${Segmented} small value=${v.stage || ''} onChange=${(s) => set({ stage: s })} options=${STAGES} />
        <span class="hint">Jak daleko jste spolu, ne jaký je člověk. ${tip && html`Další krok: ${tip[0]} <a href=${'#/prirucka/h/' + tip[1]} onClick=${onClose}>Víc</a>`}</span></div>
      <div class="field"><span class="lbl">Čím se ozývat</span><${Segmented} small value=${v.channel || ''} onChange=${(s) => set({ channel: s })} options=${CHANNELS} /></div>
      <div class="field"><span class="lbl">Styl zpráv</span><${Segmented} small value=${v.style || ''} onChange=${(s) => set({ style: s })} options=${STYLES} /></div>
      <${Field} label="Kdy se ozvat"><input value=${v.when || ''} onInput=${(e) => set({ when: e.target.value })} placeholder="Např. po 14:00, ne na sále" /></${Field}>
      <div class="row wrap gap-s">${WHEN_CHIPS.map((w) => html`<button type="button" class="chip btnchip" onClick=${() => addWhen(w)}>${w}</button>`)}</div>
      <${Field} label="Jak spolupracovat (poznámka)" hint="Piš jen to, co by si ten člověk mohl klidně přečíst. Žádné hodnocení povahy ani nálady.">
        <textarea rows="2" value=${v.collab || ''} onInput=${(e) => set({ collab: e.target.value })} placeholder="Např. Chce mít podklady den před MDT. Rád dostane krátké „Hotovo“." /></${Field}>
    </section>
    ${c.source === 'excel' && html`<p class="muted small">Kontakt je z Excelu. Údaje níže se při dalším načtení Excelu přepíšou podle Excelu, změny proto dělej raději v Excelu. Spolupráce nahoře zůstane.</p>`}
    <div class="grid2">${FIELDS.map(([k, l]) => html`<${Field} label=${l}><input value=${v[k] || ''} onInput=${(e) => set({ [k]: e.target.value })} /></${Field}>`)}</div>
  </${Modal}>`;
}
