// Vestavěné šablony e-mailů, SMS a telefonátů. {proměnné} se vyplní v aplikaci. Do šablon nepatří jména pacientů, jen kódy.
export const PROFILE_DEFAULTS = {
  jmeno: 'Zuzana Meškanová',
  role: 'koordinátorka onkologické péče',
  pracoviste: 'Chirurgická klinika 2. LF UK a FN Motol',
  linka: '4116',
  email: 'zuzana.meskanova@fnmotol.cz',
  kancelar: 'Stážovna',
  osloveni: 'Zuzko',
};

export const VAR_LABEL = {
  pacient: 'Kód pacienta', vysetreni: 'Vyšetření', datum: 'Datum', cas: 'Čas', misto: 'Místo (pavilon, patro)', lekar: 'Lékař/ka',
  co_chybi: 'Co chybí', termin_do: 'Do kdy', pracoviste_cil: 'Pracoviště', dotaz: 'Otázka / co potřebuji', zastup: 'Kdo zastupuje', navrat: 'Návrat',
  priprava: 'Příprava', kontakt_tel: 'Telefon pacienta', mdt_datum: 'Datum MDT', prilohy: 'Co posíláme',
};

export const TEMPLATES = [
  // ----- lékařům a pracovištím
  { id: 't-potvrzeni', kind: 'email', group: 'Lékařům', title: 'Potvrzení převzetí žádosti',
    subject: '{pacient}: žádost o koordinaci převzata',
    body: 'Dobrý den,\n\nděkuji za žádost o koordinaci u pacienta {pacient}. Den 0 je dnes. Pacienta kontaktuji do 2 pracovních dnů a dám vědět, jak se vyšetření daří plánovat.\n\nS pozdravem\n{moje_jmeno}\n{moje_role}, {moje_pracoviste}\nlinka {moje_linka}' },
  { id: 't-doplneni', kind: 'email', group: 'Lékařům', title: 'Doplnění chybějících údajů',
    subject: '{pacient}: prosím o doplnění k žádosti',
    body: 'Dobrý den,\n\nděkuji za žádost o koordinaci u pacienta {pacient}. Aby se nic nezdrželo, potřebuji ještě:\n{co_chybi}\n\nDěkuji a zdravím\n{moje_jmeno}, linka {moje_linka}' },
  { id: 't-rozhodnuti', kind: 'email', group: 'Lékařům', title: 'Žádost o rozhodnutí (SBAR)',
    subject: '{pacient}: {dotaz} – prosím do {termin_do}',
    body: 'Dobrý den,\n\nSituace: {dotaz}\nPozadí: pacient {pacient}, \nCo vím: \nCo potřebuji: vaše rozhodnutí do {termin_do}. Pokud se neozvete, zavolám.\n\nDěkuji\n{moje_jmeno}, linka {moje_linka}' },
  { id: 't-pripominka', kind: 'email', group: 'Lékařům', title: 'Krátká připomínka',
    subject: '{pacient}: připomínám – {dotaz}',
    body: 'Dobrý den,\n\njen krátce připomínám: {dotaz}. Potřebovala bych to do {termin_do}, aby pacient stihl MDT {mdt_datum}.\n\nDěkuji\n{moje_jmeno}' },
  { id: 't-urgence', kind: 'email', group: 'Pracovištím', title: 'Urgence výsledku',
    subject: '{pacient}: dotaz na termín výsledku – {vysetreni}',
    body: 'Dobrý den,\n\nprosím o informaci, kdy bude k dispozici výsledek vyšetření {vysetreni} u pacienta {pacient}. Pacient je plánován na onkoboard {mdt_datum}.\n\nDěkuji\n{moje_jmeno}\n{moje_role}, {moje_pracoviste}, linka {moje_linka}' },
  { id: 't-externi', kind: 'email', group: 'Pracovištím', title: 'Žádost o externí výsledky a snímky',
    subject: 'Žádost o zaslání výsledků a snímků – FN Motol',
    body: 'Dobrý den,\n\nprosím o zaslání výsledků a obrazové dokumentace ({prilohy}) pacienta, kterého identifikujeme v příloze / telefonicky, k plánovanému onkoboardu ve FN Motol. Snímky prosíme elektronicky (ePACS), zprávy zabezpečenou cestou.\n\nDěkuji\n{moje_jmeno}\n{moje_role}, {moje_pracoviste}\ntel. 224 43{linka_1} {linka_2}' },
  { id: 't-predani', kind: 'email', group: 'Pracovištím', title: 'Předání k léčbě',
    subject: '{pacient}: předání po MDT – {pracoviste_cil}',
    body: 'Dobrý den,\n\npo onkoboardu {mdt_datum} předáváme pacienta {pacient} k léčbě na vaše pracoviště. Závěr MDT a výsledky jsou v NIS. Prosím o potvrzení termínu první návštěvy, pacientovi ho předám.\n\nDěkuji\n{moje_jmeno}, linka {moje_linka}' },
  { id: 't-dovolena', kind: 'email', group: 'Ostatní', title: 'Automatická odpověď (nepřítomnost)',
    subject: 'Nepřítomnost do {navrat}',
    body: 'Dobrý den,\n\ndo {navrat} jsem mimo kancelář. Žádosti o koordinaci a urgentní věci prosím posílejte {zastup}.\nPři akutních zdravotních potížích pacienta kontaktujte ošetřujícího lékaře nebo lékaře ve službě.\n\n{moje_jmeno}' },
  // ----- pacientům
  { id: 't-termin', kind: 'email', group: 'Pacientům', title: 'Informace o termínu',
    subject: 'Termín vyšetření ve FN Motol',
    body: 'Dobrý den,\n\nposílám termín vyšetření:\n{vysetreni}\n{datum} v {cas}\nMísto: {misto}\nPříprava: {priprava}\n\nVezměte si prosím s sebou kartičku pojišťovny, doklad totožnosti a seznam léků. Kdybyste nemohl/a přijít, dejte mi prosím vědět co nejdřív.\n\nS pozdravem\n{moje_jmeno}\n{moje_role}, {moje_pracoviste}\ntel. 224 43{linka_1} {linka_2}' },
  { id: 'sms-termin', kind: 'sms', group: 'Pacientům', title: 'SMS: připomenutí termínu',
    body: 'Dobrý den, připomínám zítřejší termín ve FN Motol: {datum} v {cas}, {misto}. Kdyby něco, volejte 224 43{linka_1} {linka_2}. {moje_jmeno}' },
  { id: 'sms-nedovolano', kind: 'sms', group: 'Pacientům', title: 'SMS: prosba o zavolání',
    body: 'Dobrý den, volala jsem z FN Motol kvůli vašemu objednání. Zavolejte mi prosím zpět na 224 43{linka_1} {linka_2} (po–pá). Děkuji, {moje_jmeno}' },
  // ----- telefonáty
  { id: 'c-prvni', kind: 'call', group: 'Telefonáty', title: 'První kontakt s pacientem',
    body: '1. „Dobrý den, tady {moje_jmeno}, {moje_role} z {moje_pracoviste}. Mluvím s panem/paní…?“\n2. Ověřit datum narození.\n3. „Můžete teď mluvit? Zabere to asi 5 minut.“\n4. „Pan doktor {lekar} mě požádal, abych vám pomohla, aby vyšetření proběhla co nejrychleji a navazovala na sebe.“\n5. „Co vám zatím lékař řekl?“ (jen poslouchat)\n6. Ověřit telefon, e-mail a koho smím informovat.\n7. Překážky: doprava, práce, děti, jazyk, sluch, zdravotní omezení?\n8. Další krok: „Teď vás čeká {vysetreni}. Termín vám pošlu do…“\n9. „Zopakujete mi prosím, co vás čeká?“\n10. „Kdykoli nebudete vědět, kam dál, volejte mi: 224 43{linka_1} {linka_2}.“\n11. Zapsat kontakt.' },
  { id: 'c-pripomenuti', kind: 'call', group: 'Telefonáty', title: 'Připomenutí termínu',
    body: '1. Představit se a ověřit totožnost.\n2. „Volám připomenout zítřejší {vysetreni} v {cas}, {misto}.“\n3. „Máte přípravu? Víte, co s sebou?“ ({priprava})\n4. „Jak se k nám dostanete?“\n5. Zapsat kontakt (Důvod: Připomenutí termínu).' },
  { id: 'c-neprisel', kind: 'call', group: 'Telefonáty', title: 'Pacient nepřišel',
    body: '1. „Dobrý den, volám z FN Motol. Dnes jste měl/a termín na {vysetreni}. Chtěla jsem se ujistit, že jste v pořádku.“\n2. Zjistit důvod (zapomněl, strach, doprava, nemoc, práce).\n3. Řešit překážku, nabídnout nový termín.\n4. U fast-tracku informovat lékaře ještě dnes.\n5. Zapsat kontakt a nový termín.' },
  { id: 'c-vzkaz', kind: 'call', group: 'Telefonáty', title: 'Vzkaz na záznamník',
    body: '„Dobrý den, tady {moje_jmeno} z FN Motol, volám kvůli vašemu objednání. Zavolejte mi prosím na číslo 224 43{linka_1} {linka_2}, v pracovní dny. Děkuji.“\n(Bez diagnózy, bez slova onkologie.)' },
  { id: 'c-pracoviste', kind: 'call', group: 'Telefonáty', title: 'Objednání na pracovišti',
    body: '1. „Dobrý den, {moje_jmeno}, koordinátorka z chirurgie. Potřebuji objednat {vysetreni} pro onkologického pacienta.“\n2. Je fast-track? Říct to.\n3. Ověřit, že žádanka dorazila.\n4. Zeptat se na nejbližší termín a na uvolněné termíny.\n5. Zapsat termín, přípravu a místo. Poděkovat.' },
];
