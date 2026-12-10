// Co aplikace umí: průvodce funkcemi, první kroky a novinky.
import { html, useState, useEffect, Icon, PageHead, Card } from './h.js';
import * as store from '../store.js';
import * as engine from '../engine.js';
import { isStandalone } from '../install.js';

export const NEWS_ID = '2026-12-10';
const FEATURES = [
  ['sun', 'Dnes', '#/', 'Přehled dne na jednom místě: upomínky, dnešní termíny, lhůty, data z Excelu a rychlý zápis. Ráno přijde ranní přehled.'],
  ['cal', 'Kalendář', '#/kalendar', 'Co kdy který pacient má – termíny z aplikace i z Excelu, úkoly a osobní věci. Měsíc, týden nebo seznam, filtr podle kódu.'],
  ['user', 'Pacienti', '#/pacienti', 'Karta pacienta: stav z Excelu, lhůty, onkoboard, termíny, poznámky a kontakty. Poznámka s příznakem „vyskočí“ se ukáže hned po otevření.'],
  ['clock', 'Lhůty', '#/lhuty', 'Hlídač lhůt: 1. kontakt do 2 pracovních dnů, vyšetření do 21 dnů (pankreas 14), závěr onkoboardu. Upozorní 3 dny předem a poslední den.'],
  ['layers', 'Onkoboard', '#/onkoboard', 'Kdo jde na který termín, co chybí, seznam podkladů k odškrtnutí, zpráva lékaři i sekretariátu jedním klepnutím. Den předem přijde upozornění.'],
  ['note', 'Zápisník', '#/zapisnik', 'Pracovní i osobní upomínky, úkoly a poznámky. Opakování (denně, týdně…) a upozornění do telefonu.'],
  ['book', 'Příručka', '#/prirucka', 'Co dělat, když… – stovky situací, krizové postupy (červené tlačítko nahoře), slovník a linky. Funguje i bez internetu.'],
  ['cap', 'Akademie', '#/akademie', 'Krátké kurzy s testy, otázka dne a kartičky na opakování.'],
  ['chat', 'Šablony', '#/sablony', 'E-maily, SMS a scénáře telefonátů. U lékaře vybereš, komu píšeš, a aplikace poradí, jak a kdy. Zprávy pacientům i ukrajinsky a anglicky.'],
  ['users', 'Adresář', '#/adresar', 'Kontakty z Excelu i vlastní. U každého stav spolupráce, čím a kdy se ozvat a styl zpráv.'],
  ['star', 'Deník přínosu', '#/prinos', 'Co jsi komu ulehčila. Měsíční shrnutí pro lékaře a vedení a vývoj čísel (dny do onkoboardu, podklady).'],
  ['table', 'Excel', '#/excel', 'Načtení Excelu (jen kódy, bez jmen) a přenos kontaktů a termínů zpět do Excelu, ať se nic nezadává dvakrát.'],
  ['share', 'Předávka', '#/predavka', 'Když budeš pryč: přehled pro zástup k vytištění nebo odeslání.'],
  ['moon', 'Konec dne', '#/konec-dne', 'Pár minut odpoledne: co se povedlo, co zůstalo, co zítra – a uzavřít den.'],
  ['bell', 'Upozornění', '#/nastaveni/upozorneni', 'Ranní přehled, lhůty, onkoboard, příprava pacientů, konec dne i tvoje upomínky. Nastavíš, od kolika do kolika a jaká.'],
  ['lock', 'Bezpečí', '#/nastaveni', 'Vše je zašifrované heslem v tvém zařízení. Na server jde jen šifrovaný obsah. Záchranný klíč a záloha jsou v Nastavení.'],
];

function useSteps() {
  const [push, setPush] = useState(null);
  const [backup, setBackup] = useState(null);
  useEffect(() => {
    engine.pushSubscribed().then((s) => setPush(s || (engine.pushSupport() === 'granted' && !engine.hasServer)));
    engine.lastBackupAt().then((x) => setBackup(x || null)).catch(() => {});
  }, []);
  return [
    ['Přidat aplikaci na plochu', isStandalone(), '#/nastaveni'],
    ['Zapnout upozornění', !!push, '#/nastaveni/upozorneni'],
    ['Načíst Excel koordinace', !!store.single('excel'), '#/excel'],
    ['U lékařů vyplnit spolupráci v Adresáři', store.all('contact').some((c) => c.stage || c.channel), '#/adresar'],
    ['Zapsat první věc do Deníku přínosu', store.all('win').length > 0, '#/prinos'],
    ['Stáhnout zálohu (jednou za měsíc)', !!backup && Date.now() - new Date(backup).getTime() < 35 * 86400000, '#/nastaveni'],
  ];
}

export function NavodPage() {
  const steps = useSteps();
  const done = steps.filter(([, ok]) => ok).length;
  return html`<div class="page">
    <${PageHead} title="Co aplikace umí" sub="Průvodce funkcemi Zuzčina dne. Klepnutím otevřeš danou část." />
    <${Card} title=${`První kroky (${done}/${steps.length})`} icon="check">
      <ol class="first-steps">${steps.map(([t, ok, href]) => html`<li class=${ok ? 'ok' : ''}><span class="fs-dot">${ok ? html`<${Icon} n="check" s=${14} />` : ''}</span><a href=${href}>${t}</a></li>`)}</ol>
    </${Card}>
    <div class="feature-grid">${FEATURES.map(([i, t, href, d]) => html`<a class="feature" href=${href}><span class="feature-ico"><${Icon} n=${i} s=${20} /></span><div><b>${t}</b><p class="small">${d}</p></div></a>`)}</div>
    <${Card} title="Pravidla, která platí všude" icon="shield">
      <ul class="plain">
        <li>U pacientů jen kódy (MA-012, PR-003, PA-001). Jména, rodná čísla a diagnózy zůstávají v Excelu.</li>
        <li>U kolegů jen to, co by si mohli klidně přečíst – žádné hodnocení nálady ani povahy.</li>
        <li>Když zapomeneš heslo, data otevře jen záchranný klíč. Měj ho uložený doma.</li>
      </ul>
    </${Card}>
  </div>`;
}

/** Lišta s novinkami na obrazovce Dnes (zmizí po zavření). */
export function NewsBanner() {
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('zd-news') === NEWS_ID; } catch (e) { return false; } });
  if (hidden) return null;
  const hide = () => { try { localStorage.setItem('zd-news', NEWS_ID); } catch (e) { /* */ } setHidden(true); };
  return html`<div class="news">
    <${Icon} n="star" s=${18} /><div class="grow"><b>Nové:</b> hlídač lhůt, onkoboard, ranní přehled, předávka pro zástup, konec dne a vývoj čísel. <a href="#/navod" onClick=${hide}>Co aplikace umí</a></div>
    <button class="icon-btn sm" onClick=${hide} aria-label="Zavřít"><${Icon} n="x" s=${16} /></button>
  </div>`;
}
