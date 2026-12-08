// Z obsahu Příručky udělá dokumenty pro vyhledávání (pole a váhy).
import { plain } from './search.js';

export const TYPE_LABEL = {
  situace: 'Co dělat', navod: 'Návod', pravo: 'Právo', pomoc: 'Pomoc', krok: 'Krok cesty', strom: 'Rozcestník', info: 'Info',
  pojem: 'Slovník', kontakt: 'Kontakt', poznamka: 'Moje poznámka',
};

export function makeDocs(kb, extra = []) {
  const docs = [];
  for (const e of kb.entries) {
    const body = [e.intro, ...e.sec.map((s) => s[1])].join('\n');
    const treeText = e.tree ? Object.values(e.tree.nodes).map((n) => [n.q, n.end, n.body, (n.opts || []).map((o) => o[0]).join(' ')].join(' ')).join(' ') : '';
    docs.push({
      key: e.id, kind: e.y, title: e.t, summary: e.s, urgency: e.p, cat: e.c,
      boost: e.y === 'strom' ? 2 : e.p >= 3 ? 1.5 : 0,
      fields: [[e.t, 10], [e.kw.join(' '), 6], [e.s, 3], [plain(body) + ' ' + treeText, 1]],
      text: e.s + '\n' + body,
    });
  }
  for (const g of kb.glossary) {
    docs.push({
      key: g.id, kind: 'pojem', title: g.t, summary: g.d, urgency: 0,
      fields: [[g.t, 10], [g.syn.join(' '), 8], [g.d, 2]], text: g.d,
    });
  }
  for (const c of kb.contacts) {
    docs.push({
      key: c.id, kind: 'kontakt', title: c.n, summary: c.d, urgency: 0,
      fields: [[c.n, 9], [c.kw.join(' ') + ' ' + c.tel.join(' '), 6], [c.d + ' ' + c.pro + ' ' + c.kdy, 2]], text: c.d,
    });
  }
  for (const x of extra) docs.push(x);
  return docs;
}
