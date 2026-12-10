// Hlídač: z lhůt, onkoboardů, termínů a nastavení vytváří automatická upozornění (položky typu 'alert').
// Stejná data → stejná ID na všech zařízeních. Nevytváří upozornění s časem v minulosti (žádná vlna starých pushů).
import * as store from './store.js';
import { notifyCfg } from './agenda.js';
import { computeAlerts } from './lhuty.js';

export async function runWatcher(now = new Date()) {
  if (!store.isUnlocked()) return 0;
  const cands = computeAlerts(now, notifyCfg());
  const have = new Map(store.all('alert').map((a) => [a.id, a]));
  const keepFrom = now.getTime() - 6 * 3600000;
  const want = new Map();
  for (const c of cands) {
    const t = new Date(c.remindAt).getTime();
    if (t > now.getTime() || (have.has(c.id) && t > keepFrom)) want.set(c.id, c);
  }
  const save = [];
  for (const [id, c] of want) {
    const h = have.get(id);
    if (!h || h.title !== c.title || h.remindAt !== c.remindAt || h.open !== c.open || h.kind !== c.kind) save.push({ ...(h || {}), ...c, id, type: 'alert', auto: true });
  }
  const del = [...have.keys()].filter((id) => !want.has(id));
  if (save.length) await store.saveMany(save);
  for (const id of del) await store.remove(id);
  return save.length + del.length;
}
