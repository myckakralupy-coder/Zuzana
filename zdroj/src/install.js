// Instalace na plochu: Android a počítač nabídnou instalaci přímo (beforeinstallprompt), iPhone jen přes Sdílet → Přidat na plochu.
let deferred = null;
const subs = new Set();
const fire = () => { for (const f of subs) f(); };

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; fire(); });
window.addEventListener('appinstalled', () => { deferred = null; try { localStorage.setItem('zd-installed', '1'); } catch (e) { /* */ } fire(); });

export const onInstallChange = (fn) => { subs.add(fn); return () => subs.delete(fn); };
export function isStandalone() {
  return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
}
export function platform() {
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}
/** Na iPhonu jde instalovat jen ze Safari (Chrome a další prohlížeče na iOS tuhle volbu často nemají). */
export const iosNotSafari = () => platform() === 'ios' && /crios|fxios|edgios|opios/i.test(navigator.userAgent || '');
export const canPrompt = () => !!deferred;
export async function promptInstall() {
  if (!deferred) return 'manual';
  const ev = deferred;
  deferred = null;
  ev.prompt();
  let outcome = 'dismissed';
  try { outcome = (await ev.userChoice).outcome; } catch (e) { /* */ }
  fire();
  return outcome;
}
