// Pojistka spuštění (obyčejný skript, běží před aplikací).
// Když se aplikace nerozjede – nenačte se některý soubor, rozbije se mezipaměť po aktualizaci
// nebo spadne start – ukáže důvod a tlačítko „Opravit načítání“. To smaže jen stažené soubory
// aplikace (mezipaměť a service worker), nikdy data: zašifrovaný trezor v zařízení zůstává.
// Když se minulé spuštění nedokončilo, zapne bezpečný režim (bez automatických výpočtů).
(function () {
  var errs = [];
  var box = null;
  var prev = null;
  try { prev = localStorage.getItem('zd-boot'); localStorage.setItem('zd-boot', 'pending:' + Date.now()); } catch (e) {}
  window.__zdSafe = !!(prev && prev.indexOf('pending:') === 0);
  window.__zdErrors = errs;
  // Stránka, která stihne zareagovat na zavření nebo odchod do pozadí, nezamrzla → start v pořádku.
  var markOk = function () { try { localStorage.setItem('zd-boot', 'ok'); } catch (e) {} };
  window.addEventListener('pagehide', markOk);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') markOk(); });

  function note(msg) { if (errs.length < 6) errs.push(String(msg).slice(0, 240)); }
  window.addEventListener('error', function (e) {
    var t = e && e.target;
    if (t && t !== window && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
      note('Nenačetl se soubor ' + (t.src || t.href || '').split('/').pop());
      if (t.tagName === 'SCRIPT') show('Nenačetla se část aplikace.');
      return;
    }
    note(e && e.message ? e.message : 'Neznámá chyba');
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    note(r && r.message ? r.message : r);
  });

  function el(tag, cls, text) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text) x.textContent = text;
    return x;
  }
  function repair() {
    var jobs = [];
    try {
      if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
        return Promise.all(rs.map(function (r) { return r.unregister(); }));
      }));
    } catch (e) {}
    try {
      if (window.caches) jobs.push(caches.keys().then(function (ks) {
        return Promise.all(ks.map(function (k) { return caches.delete(k); }));
      }));
    } catch (e) {}
    var go = function () { location.reload(); };
    Promise.all(jobs).then(go, go);
    setTimeout(go, 4000);
  }
  function show(reason) {
    if (box || window.__zdStarted || !document.body) return;
    box = el('div', 'rescue');
    box.setAttribute('role', 'alert');
    var card = el('div', 'auth-card');
    card.appendChild(el('h1', '', 'Aplikace se nespustila'));
    card.appendChild(el('p', '', reason + ' Data v zařízení jsou v bezpečí.'));
    if (errs.length) card.appendChild(el('p', 'muted small rescue-detail', errs.join(' · ')));
    var fix = el('button', 'btn primary big', 'Opravit načítání');
    fix.type = 'button';
    fix.addEventListener('click', function () { fix.disabled = true; fix.textContent = 'Opravuji…'; repair(); });
    var again = el('button', 'btn', 'Zkusit znovu');
    again.type = 'button';
    again.addEventListener('click', function () { location.reload(); });
    var row = el('div', 'rescue-actions');
    row.appendChild(fix); row.appendChild(again);
    card.appendChild(row);
    card.appendChild(el('p', 'muted small', '„Opravit načítání“ znovu stáhne soubory aplikace. Zašifrovaná data, heslo i nastavení zůstanou. Když to nepomůže, pošli snímek této obrazovky.'));
    box.appendChild(card);
    document.body.appendChild(box);
  }
  window.__zdRescue = show;
  window.__zdHideRescue = function () { if (box && box.parentNode) box.parentNode.removeChild(box); box = null; };
  setTimeout(function () { if (!window.__zdStarted) show('Aplikace se nenačetla do 10 sekund.'); }, 10000);
})();
