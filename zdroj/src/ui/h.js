// Společné UI: html (htm + Preact), hooky na data, ikony, modální okna, drobné komponenty.
import { h, Fragment } from 'preact';
import { useState, useEffect, useMemo, useRef, useCallback, useErrorBoundary } from 'preact/hooks';
import htm from 'htm';
import * as store from '../store.js';
import { state as engineState, onState } from '../engine.js';

export const html = htm.bind(h);

/** Pojistka: když část obrazovky spadne, ukáže chybu místo zamrznutí. Zbytek aplikace jede dál. */
export function Safe({ children, label = 'Tahle část' }) {
  const [err, reset] = useErrorBoundary((e) => {
    console.error(e);
    try { localStorage.setItem('zd-last-error', new Date().toISOString() + ' ' + String((e && e.stack) || e).slice(0, 800)); } catch (x) { /* jen záznam */ }
  });
  if (err) return html`<div class="card crash" role="alert">
    <h3>${label} se nepodařila zobrazit</h3>
    <p class="small">${String((err && err.message) || err)}</p>
    <p class="muted small">Data jsou v pořádku. Pošli prosím snímek této zprávy.</p>
    <div class="row wrap gap-s"><button class="btn" onClick=${() => reset()}>Zkusit znovu</button><button class="btn ghost" onClick=${() => location.reload()}>Načíst aplikaci znovu</button></div>
  </div>`;
  return children;
}
export { h, Fragment, useState, useEffect, useMemo, useRef, useCallback };

/** Překreslí komponentu při změně dat nebo stavu aplikace. */
export function useData() {
  const [, set] = useState(0);
  useEffect(() => {
    const a = store.subscribe(() => set((x) => x + 1));
    const b = onState(() => set((x) => x + 1));
    return () => { a(); b(); };
  }, []);
  return engineState;
}

export function nav(path) { if (location.hash !== '#' + path) location.hash = path; }
export function back(fallback = '/') { if (history.length > 1) history.back(); else nav(fallback); }

// --- ikony (tahové, 24×24)
const P = {
  sun: 'M12 4V2M12 22v-2M4.9 4.9 3.5 3.5M20.5 20.5l-1.4-1.4M4 12H2M22 12h-2M4.9 19.1l-1.4 1.4M20.5 3.5l-1.4 1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
  note: 'M8 2v3M16 2v3M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM8 11h8M8 15h5',
  book: 'M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5ZM19 19H6.5M8 7h7M8 11h5',
  cap: 'M22 10 12 5 2 10l10 5 10-5ZM6 12v5c3 2 9 2 12 0v-5M22 10v6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-4.3-4.3',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM22 7l-10 6L2 7',
  star: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9Z',
  check: 'M20 6 9 17l-5-5',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6 6 18M6 6l12 12',
  right: 'M9 18l6-6-6-6',
  left: 'M15 18l-6-6 6-6',
  alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01',
  lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 11V7a5 5 0 0 1 10 0v4',
  cloud: 'M17.5 19H8a6 6 0 1 1 1.4-11.8A6 6 0 0 1 20 9.6a4.5 4.5 0 0 1-2.5 9.4Z',
  cloudoff: 'M2 2l20 20M5.8 5.8A6 6 0 0 0 8 19h9.5c.7 0 1.3-.1 1.9-.4M21.5 15.6A4.5 4.5 0 0 0 20 9.6a6 6 0 0 0-8.6-3.4',
  sync: 'M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  upload: 'M12 21V9M7 14l5-5 5 5M5 3h14',
  copy: 'M9 9h11v11H9ZM5 15H4V4h11v1',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 13h8M8 17h5',
  table: 'M3 3h18v18H3ZM3 9h18M3 15h18M9 3v18',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z',
  sos: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.9 4.9l4.3 4.3M14.8 14.8l4.3 4.3M14.8 9.2l4.3-4.3M4.9 19.1l4.3-4.3',
  route: 'M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9 16h5.5a3.5 3.5 0 0 0 0-7H12',
  play: 'M6 4l14 8-14 8Z',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8Z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
  layers: 'M12 2 2 7l10 5 10-5ZM2 17l10 5 10-5M2 12l10 5 10-5',
  cards: 'M4 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM7 3h13a2 2 0 0 1 2 2v11',
  menu: 'M3 6h18M3 12h18M3 18h18',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  cal: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  repeat: 'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
  flag: 'M4 22v-7M4 15V3h13l-2.5 6L17 15Z',
  home: 'M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9',
  mobile: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18h2',
  share: 'M12 3v12M8 7l4-4 4 4M7 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1',
  plussq: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM12 8v8M8 12h8',
  dots: 'M12 5h.01M12 12h.01M12 19h.01',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
};
export function Icon({ n, s = 20, fill = false, cls = '' }) {
  return html`<svg class=${'ic ' + cls} width=${s} height=${s} viewBox="0 0 24 24" fill=${fill ? 'currentColor' : 'none'}
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${P[n] || P.info} /></svg>`;
}

// --- modální okno (na telefonu jako list zespodu)
export function Modal({ title, onClose, children, wide = false, footer = null }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose && onClose(); };
    document.addEventListener('keydown', k);
    document.body.classList.add('modal-open');
    return () => { document.removeEventListener('keydown', k); document.body.classList.remove('modal-open'); };
  }, []);
  return html`<div class="modal-back" onClick=${(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
    <div class=${'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label=${title}>
      <div class="modal-head"><h2>${title}</h2>${onClose && html`<button type="button" class="icon-btn" onClick=${onClose} aria-label="Zavřít"><${Icon} n="x" /></button>`}</div>
      <div class="modal-body">${children}</div>
      ${footer && html`<div class="modal-foot">${footer}</div>`}
    </div></div>`;
}

export function Empty({ icon = 'info', title, children }) {
  return html`<div class="empty"><${Icon} n=${icon} s=${28} /><div><b>${title}</b>${children && html`<div class="muted">${children}</div>`}</div></div>`;
}

export function Segmented({ value, options, onChange, small = false }) {
  return html`<div class=${'seg' + (small ? ' small' : '')} role="tablist">${options.map(([v, label]) => html`
    <button type="button" role="tab" aria-selected=${value === v} class=${value === v ? 'on' : ''} onClick=${() => onChange(v)}>${label}</button>`)}</div>`;
}

export function Field({ label, hint, children, error }) {
  return html`<label class="field"><span class="lbl">${label}</span>${children}${error ? html`<span class="err">${error}</span>` : hint && html`<span class="hint">${hint}</span>`}</label>`;
}

export function Card({ title, icon, action, children, cls = '' }) {
  return html`<section class=${'card ' + cls}>
    ${(title || action) && html`<div class="card-head">${icon && html`<${Icon} n=${icon} />`}<h3>${title}</h3><span class="grow" />${action}</div>`}
    ${children}</section>`;
}

export function PageHead({ title, sub, backTo, actions }) {
  return html`<header class="page-head">
    ${backTo && html`<button class="icon-btn" onClick=${() => back(backTo)} aria-label="Zpět"><${Icon} n="left" /></button>`}
    <div class="grow"><h1>${title}</h1>${sub && html`<p class="sub">${sub}</p>`}</div>${actions}</header>`;
}
