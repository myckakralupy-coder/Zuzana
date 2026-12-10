// Vstupní bod: service worker (offline + upozornění), načtení stavu, vykreslení.
import { render } from 'preact';
import { html } from './ui/h.js';
import { App } from './ui/app.js';
import { boot, markUpdate } from './engine.js';
import * as engine from './engine.js';
import './install.js'; // zachytí nabídku instalace na plochu hned po startu
import { loadKB } from './kb/load.js';

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service worker', e));
  // nová verze se nainstalovala na pozadí → nabídnout obnovení (první instalace se nehlásí)
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) markUpdate(); });
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.open) location.hash = e.data.open; });
}
render(html`<${App} />`, document.getElementById('app'));
boot().then(() => {
  window.__zdStarted = true;
  if (window.__zdHideRescue) window.__zdHideRescue();
  // zamčená obrazovka / první spuštění: nic těžkého neběží, start je hotový (po odemčení hlídá engine)
  if (engine.state.phase !== 'ready') { try { localStorage.setItem('zd-boot', 'ok'); } catch (e) { /* nic */ } }
}).catch((e) => {
  console.error(e);
  const msg = 'Při spuštění nastala chyba: ' + String((e && e.message) || e) + '.';
  if (window.__zdRescue) window.__zdRescue(msg);
  else document.getElementById('app').textContent = msg + ' Zkus stránku obnovit. Data v zařízení zůstávají.';
});
loadKB().catch(() => {});
