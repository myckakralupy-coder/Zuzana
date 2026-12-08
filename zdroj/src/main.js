// Vstupní bod: service worker (offline + upozornění), načtení stavu, vykreslení.
import { render } from 'preact';
import { html } from './ui/h.js';
import { App } from './ui/app.js';
import { boot } from './engine.js';
import { loadKB } from './kb/load.js';

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service worker', e));
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.open) location.hash = e.data.open; });
}
render(html`<${App} />`, document.getElementById('app'));
boot().catch((e) => {
  console.error(e);
  document.getElementById('app').innerHTML = '<div class="auth"><div class="auth-card"><h1>Aplikaci se nepodařilo spustit</h1><p>' +
    String(e && e.message || e).replace(/</g, '&lt;') + '</p><p>Zkus stránku obnovit. Data v zařízení zůstávají.</p></div></div>';
});
loadKB().catch(() => {});
