// Adresář lékařů, sester a pracovišť (z Excelu + vlastní). Žádní pacienti.
import { html, useState, useData, Icon, Modal, Empty, Field, PageHead, Segmented } from './h.js';
import * as store from '../store.js';
import { toast } from '../engine.js';
import { telHref, lineToPhone } from '../kb/numbers.js';
import { fold } from '../kb/search.js';

const FIELDS = [['name', 'Jméno / název'], ['role', 'Role'], ['workplace', 'Pracoviště'], ['line', 'Linka / telefon'], ['workMobile', 'Služební mobil'],
  ['mobile', 'Mobil'], ['email', 'E-mail'], ['howTo', 'Jak objednat'], ['hours', 'Dny a časy'], ['note', 'Poznámka']];

function Phone({ v }) { return v ? html`<a class="num" href=${telHref(v)}><${Icon} n="phone" s=${14} />${lineToPhone(v)}</a>` : null; }

export function AdresarPage() {
  useData();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('vse');
  const [edit, setEdit] = useState(null);
  const all = store.all('contact').sort((a, b) => (a.name || '').localeCompare(b.name || '', 'cs'));
  const roles = [...new Set(all.map((c) => c.role).filter(Boolean))].slice(0, 6);
  const fq = fold(q.trim());
  const list = all.filter((c) => (role === 'vse' || c.role === role) && (!fq || fold([...FIELDS.map(([k]) => c[k] || ''), c.collab || ''].join(' ')).includes(fq)));
  return html`<div class="page">
    <${PageHead} title="Adresář" sub="Lékaři, sestry a pracoviště. Načítá se z Excelu, vlastní kontakty můžeš přidat."
      actions=${html`<button class="btn primary" onClick=${() => setEdit({})}><${Icon} n="plus" /> Přidat</button>`} />
    <div class="row wrap gap-s mb">
      <div class="search-box small grow"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Hledat jméno, pracoviště, CT, MR…" /></div>
      ${roles.length > 1 && html`<${Segmented} small value=${role} onChange=${setRole} options=${[['vse', 'Vše'], ...roles.map((r) => [r, r])]} />`}
    </div>
    ${list.length ? html`<div class="contact-grid">${list.map((c) => html`<div class="contact" key=${c.id}>
      <div class="row between"><b>${c.name}</b><button class="icon-btn" onClick=${() => setEdit(c)} aria-label="Upravit"><${Icon} n="edit" s=${16} /></button></div>
      <span class="muted small">${[c.role, c.workplace].filter(Boolean).join(' · ')}${c.source === 'excel' ? ' · z Excelu' : ''}</span>
      ${c.howTo && html`<p class="small">${c.howTo}</p>`}${c.hours && html`<p class="small muted">${c.hours}</p>`}
      ${c.collab && html`<p class="small collab" title="Jak spolupracovat"><${Icon} n="chat" s=${14} /> ${c.collab}</p>`}
      <div class="row wrap gap-s"><${Phone} v=${c.line} /><${Phone} v=${c.workMobile} /><${Phone} v=${c.mobile} />
        ${c.email && html`<a class="btn sm ghost" href=${'mailto:' + c.email}><${Icon} n="mail" s=${14} /> E-mail</a>`}</div>
    </div>`)}</div>` : html`<${Empty} icon="users" title=${all.length ? 'Nic nenalezeno' : 'Adresář je prázdný'}>${all.length ? '' : html`Načti Excel (list Adresář) v sekci <a href="#/excel">Excel</a>, nebo přidej kontakt.`}</${Empty}>`}
    ${edit && html`<${ContactEditor} c=${edit} onClose=${() => setEdit(null)} />`}
  </div>`;
}

function ContactEditor({ c, onClose }) {
  const [v, setV] = useState({ ...c });
  const save = async () => {
    if (!(v.name || '').trim()) { toast('Vyplň jméno', 'warn'); return; }
    await store.save({ ...v, type: 'contact', source: v.source || 'own' }); toast('Uloženo'); onClose();
  };
  return html`<${Modal} title=${c.id ? 'Upravit kontakt' : 'Nový kontakt'} onClose=${onClose}
    footer=${html`${c.id && html`<button class="btn ghost danger" onClick=${async () => { if (confirm('Smazat kontakt?')) { await store.remove(c.id); onClose(); } }}><${Icon} n="trash" s=${16} /></button>`}
      <span class="grow" /><button class="btn ghost" onClick=${onClose}>Zrušit</button><button class="btn primary" onClick=${save}>Uložit</button>`}>
    ${c.source === 'excel' && html`<p class="muted small">Kontakt je z Excelu. Při dalším načtení Excelu se údaje přepíšou podle Excelu, změny proto dělej raději v Excelu. Pole „Jak spolupracovat“ zůstane.</p>`}
    <div class="grid2">${FIELDS.map(([k, l]) => html`<${Field} label=${l}><input value=${v[k] || ''} onInput=${(e) => setV({ ...v, [k]: e.target.value })} /></${Field}>`)}</div>
    <${Field} label="Jak spolupracovat" hint="Co mu/jí vyhovuje: SMS, e-mail nebo osobně, kdy ne (sál, vizita), co od tebe nejvíc potřebuje. Věcně a s respektem, bez hodnocení.">
      <textarea rows="2" value=${v.collab || ''} onInput=${(e) => setV({ ...v, collab: e.target.value })} placeholder="Např. Nejlépe SMS po 14:00. Chce mít podklady den před MDT." /></${Field}>
  </${Modal}>`;
}
