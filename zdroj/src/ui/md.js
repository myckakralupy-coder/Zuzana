// Malý vykreslovač textů Příručky: odstavce, seznamy, citace, **tučně**, [[odkaz]], {{číslo}}.
import { html, Icon } from './h.js';
import { entry } from '../kb/load.js';
import * as store from '../store.js';
import { HOSP_BY_KEY, telHref, lineToPhone } from '../kb/numbers.js';

export function hospNumber(key) {
  const s = store.single('settings');
  const own = s && s.numbers && s.numbers[key];
  if (own) return own;
  return HOSP_BY_KEY[key] && HOSP_BY_KEY[key].def || '';
}

export function Num({ k }) {
  const raw = k.trim();
  if (/^[\d\s+]+$/.test(raw)) {
    return html`<a class="num" href=${telHref(raw)}><${Icon} n="phone" s=${14} />${raw}</a>`;
  }
  const def = HOSP_BY_KEY[raw];
  const val = hospNumber(raw);
  const label = def ? def.label.replace(/ – .*$/, '').replace(/ \/ .*$/, '') : raw;
  if (val) return html`<a class="num" href=${telHref(val)} title=${def ? def.label : raw}><${Icon} n="phone" s=${14} />${label}: ${lineToPhone(val)}</a>`;
  return html`<a class="num missing" href=${'#/nastaveni/cisla?k=' + raw} title="Doplň číslo v Nastavení"><${Icon} n="plus" s=${14} />${label} (doplň číslo)</a>`;
}

function inline(text, keyBase = '') {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\[\[[^\]]+\]\]|\{\{[^}]+\}\})/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(html`<b key=${keyBase + i}>${tok.slice(2, -2)}</b>`);
    else if (tok.startsWith('[[')) {
      const [id, label] = tok.slice(2, -2).split('|');
      const e = entry(id.trim());
      out.push(html`<a key=${keyBase + i} class="xref" href=${'#/prirucka/h/' + id.trim()}>${label || (e ? e.t : id)}</a>`);
    } else out.push(html`<${Num} key=${keyBase + i} k=${tok.slice(2, -2)} />`);
    last = m.index + tok.length; i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** opts.check = true: číslované kroky jako zaškrtávací seznam */
export function Md({ text, check = false }) {
  if (!text) return null;
  const blocks = [];
  let list = null, para = [];
  const flushPara = () => { if (para.length) { blocks.push({ t: 'p', text: para.join(' ') }); para = []; } };
  const flushList = () => { if (list) { blocks.push(list); list = null; } };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    let m;
    if ((m = line.match(/^(\d+)\.\s+(.*)$/))) { flushPara(); if (!list || list.t !== 'ol') { flushList(); list = { t: 'ol', items: [] }; } list.items.push(m[2]); continue; }
    if ((m = line.match(/^-\s+(.*)$/))) { flushPara(); if (!list || list.t !== 'ul') { flushList(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); blocks.push({ t: 'q', text: m[1] }); continue; }
    flushList(); para.push(line);
  }
  flushPara(); flushList();
  return html`<div class="md">${blocks.map((b, bi) => {
    if (b.t === 'p') return html`<p key=${bi}>${inline(b.text, bi + '-')}</p>`;
    if (b.t === 'q') return html`<blockquote key=${bi}>${inline(b.text, bi + '-')}</blockquote>`;
    if (b.t === 'ul') return html`<ul key=${bi}>${b.items.map((it, ii) => html`<li key=${ii}>${inline(it, bi + '-' + ii + '-')}</li>`)}</ul>`;
    if (check) return html`<${CheckList} key=${bi} items=${b.items} base=${bi} />`;
    return html`<ol key=${bi}>${b.items.map((it, ii) => html`<li key=${ii}>${inline(it, bi + '-' + ii + '-')}</li>`)}</ol>`;
  })}</div>`;
}

import { useState } from 'preact/hooks';
function CheckList({ items, base }) {
  const [done, setDone] = useState({});
  return html`<ol class="checklist">${items.map((it, ii) => html`
    <li key=${ii} class=${done[ii] ? 'done' : ''}>
      <button type="button" class="tick" aria-pressed=${!!done[ii]} aria-label="Hotovo" onClick=${() => setDone({ ...done, [ii]: !done[ii] })}>
        ${done[ii] ? html`<${Icon} n="check" s=${14} />` : ii + 1}</button>
      <span>${inline(it, base + '-' + ii + '-')}</span></li>`)}</ol>`;
}
export { inline };
