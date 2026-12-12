# Zuzčin den – plán a stav (pro navázání práce)

PWA pro Zuzanu Meškanovou (K2 koordinátorka, Chirurgická klinika 2. LF UK a FN Motol; prs, kolorektum, pankreas).
Telefon i PC, offline, E2E šifrování (WebCrypto), sync přes Supabase EU (čeká na potvrzení organizace),
hosting GitHub Pages (čeká na repo „zuzcin-den“). V aplikaci jen KÓDY pacientů (MA-001, PR-001, PA-001), nikdy jména/RČ/dg.

## Hotové moduly (src/)
util.js · crypto.js · db.js (IndexedDB items/meta) · store.js (šifrované položky, SINGLE_IDS) · server.js (Supabase) ·
config.js (doplní build) · engine.js (účet, odemčení, sync, upomínky, push, zálohy)

## Příručka (Task 25+26) – formát obsahu content/kb/*.md
- `# Kategorie` + `@kat id` + popis
- `## Název` = heslo; meta řádky `@id`, `@typ` (situace|navod|pravo|pomoc|krok|strom), `@pilne` 0–3, `@krok` (den0,podklady,mdt,plan,lecba,sledovani,paliativa,kdykoli), `@oblast` (vse|prs|kolorektum|pankreas), `@klic` synonyma, `@viz` id, `@zdroj`
- `> shrnutí` (první citace), sekce `### Hned` `### Postup` (číslované = kroky průvodce) `### Co říct` `### Nedělej` `### Komu dát vědět` `### Zapiš` `### Proč` `### Tip`
- inline: **tučně**, [[id]] / [[id|text]] odkaz, {{155}} veřejné číslo (tel), {{kpr}} interní číslo z Nastavení (HOSP_NUMBERS v src/kb/numbers.js)
- rozcestník (`@typ strom`): `? uzel | otázka`, pod tím `- odpověď → uzel|[[id]]`, konec `! uzel | titulek` + text
- slovník content/slovnik.md: `= Pojem | synonyma` + `@oblast` + text
- kontakty content/kontakty.md: `= Název` + `@tel @web @mail @kdy @pro @kat @klic` + popis
- build: `node tools/build-kb.mjs` → dist/kb.json; vyhledávání src/kb/search.js (bez diakritiky, stemmer, prefix, překlepy)

## Ověřená veřejná fakta (12/2026)
FN Motol spojovatelka 224 431 111; linka XXXX = 224 43X XXX; Urgentní příjem dosp. 6767; Onkologická klinika 4760;
Klinika zobrazovacích metod 8133/8124; Mamologická poradna 4182 (út, pá), Proktologická 4182 (po, st); Diabetologie 4082;
Nukleární medicína 4626; Rehabilitace 9283; sociální pracovnice pro Onkologickou kliniku 224 431 172 (web FN Motol).
Krize: 116 123, RIAPS 222 586 768, Bohnice CKI 284 016 110, Pražská linka důvěry 222 580 697, Bílý kruh 116 006,
Senior telefon 800 157 157, Elpida 800 200 007, SMS pro neslyšící 603 111 158, tísňové SMS na 112/150/155/158, app Záchranka.
Amelie 739 001 123 / 283 880 316; Cesta domů 266 712 610, poradna 775 166 863; České ILCO www.ilco.cz; VZP 952 222 222.
Koordinátor: od 1/2026 povinně v každém KOC; K1 diagnostika→KOC, K2 uvnitř centra; nezdravotník musí znát hranice role.
Screening: prs ženy 45+ á 2 roky; kolorektum 45–74 (od 1/2026) TOKS á 2 roky nebo screeningová koloskopie.
Dlouhodobé ošetřovné až 90 dní, RPDP vystaví lékař lůžkové péče; u paliativní péče doma bez hospitalizace.

## Proces (shodně s Excelem)
Den 0 = písemná žádost lékaře; 1. kontakt do 2 prac. dnů; staging do 21 dní (pankreas 14); MDT do 7 dní; závěr MDT = konec koordinace.
Stav případu: Otevřený/Pozastavený/Uzavřený. Stav vyšetření: Indikováno → Žádanka odeslána → Objednáno → Provedeno →
Provedeno jinde – čeká na zaslání → Výsledek k dispozici / Nebude se provádět. Důvody zpoždění: Kapacita pracoviště, Chybí žádanka,
Pacient nedostupný / odložil, Zdravotní stav, Čeká na jiný výsledek, Administrativa, Jiné.
Kontakty (Excel): Kanál, S kým, Důvod, Výsledek (Vyřízeno/Čeká se na odpověď/Nedovoláno/Eskalováno lékaři), Vykázán výkon, Délka.

## Stav (8. 12. 2026)
- [x] Task 25: tools/build-kb.mjs, src/kb/search.js, src/kb/numbers.js, src/kb/docs.js, src/kb/load.js
- [x] Task 26: 244 hesel (159 situací, 8 rozcestníků, 51 návodů…), slovník 246, kontakty 49
- [x] Task 21: UI src/ui/*.js, public/ (styles, index, manifest, sw.template.js, ikony), build.mjs → dist/
- [x] Task 22: content/akademie.md (10 modulů, 78 otázek), kartičky, otázka dne, src/data/templates.js (16 šablon)
- [x] E2E test: tools/e2e.py (Chrome, local mode, import /tmp/test_koordinace.xlsx se smyšlenými pacienty) – bez chyb
- [x] Task 23: Supabase HOTOVO 8. 12.: projekt zuzcin-den, ref xmooikwmmnzpqwfckflg (Frankfurt, free). DB založena přes SQL editor (001_init.sql + 002_setup.sql), funkce nasazené, cron běží, VAPID vytvořen. Serverové testy přes pg_net prošly (registrace/allowlist, přihlášení, keyring, vault upsert+pull, upomínka odeslána cronem, RLS, obnova klíčem); testovací účet smazán. Připraveno supabase/migrations/001_init.sql + functions register, recover, send-reminders
      (verify_jwt=false u všech tří; tajné hodnoty NE v env, ale ve Vaultu: zd_cron_secret (vygenerovat v DB), VAPID si send-reminders vytvoří sám (zd_vapid_private_jwk + app_config vapid_public); app_config vapid_subject = URL projektu;
       allowlist zuzana.meskanova@fnmotol.cz; pg_cron: send-reminders každou minutu přes pg_net, take_snapshots denně)
      → build: ZD_SUPABASE_URL=… ZD_SUPABASE_KEY=… node build.mjs
- [x] Task 24: GitHub Pages HOTOVO: https://myckakralupy-coder.github.io/Zuzana/ (repo myckakralupy-coder/Zuzana, main, root = dist/, zdroje v zdroj/). Pozor: stejný origin jako jiná aplikace uživatele (mycka-app) – doporučen samostatný origin.
- Nasazení nové verze: v zapp ZD_SUPABASE_URL=https://xmooikwmmnzpqwfckflg.supabase.co ZD_SUPABASE_KEY=sb_publishable_p4txIwFAq-DdkBYGoySibA_crrn0iV5 node build.mjs → zkopírovat dist/. do /home/claude/zuzana, zdroje do zuzana/zdroj, commit, push main.

## 9. 12. 2026 – kalendář, pacienti, osobní, upozornění, instalace (Task 28–33)
- Nová logika `src/agenda.js`: druhy termínů (EVENT_CATS, barvy c-*), `collectItems(from,to,{types,code})` (event + note s remindAt + Excel: další krok, MDT, vyšetření; duplicita app×Excel se skryje),
  `patientIndex()`, opakování (`nextOccurrence`, repeat: den|pracden|tyden|mesic), plán upozornění (`notifyCfg` ze settings.notify {from,to,workdaysOnly,silent,types{prace,terminy,osobni}},
  `shiftIntoWindow`, `notifyAt`, `buildPlan`, `notifyText`). Testy logiky: bundle esbuild → /tmp/agenda-test/t.mjs (22 kontrol).
- Položky: `event` {personal, cat, title, patient, start, allDay, place, text, remindBefore, remindAt}; `note` navíc {personal, repeat, popup}; `patient` {code, archived}.
- UI: `ui/kalendar.js` (#/kalendar?v=mesic|tyden|seznam&d=YYYY-MM-DD&p=kód; CalRow, EventEditor), `ui/pacienti.js` (#/pacienti, #/pacient/KÓD; vyskakovací poznámky = note.popup),
  `ui/telefon.js` (InstallButton/InstallHelp, NotifyButton/NotifyControl, PhoneSetupCard na Dnes, #/nastaveni/upozorneni, UpdateBanner), `src/install.js` (beforeinstallprompt).
  Navigace: mobil Dnes · Kalendář · Pacienti · Zápisník · Další (Příručka v Další + lupa nahoře).
- Upozornění: engine `refreshReminders(toServer)` → meta 'notifyPlan' {at:{id:iso}, silent} + server reminders (časy už posunuté do povolených hodin);
  SW čte plán, rozšifruje položku (cachedKey) a ukáže text; víc pushů naráz → tiché obnovení; bez plánu fallback na staré chování.
- Excel import: časy zaokrouhlené na minutu (12:59:59,999 → 13:00).
- Excel v2.1 (/home/claude/out/Koordinace_onko_Motol_v2_1.xlsx): Vyšetření → Pracoviště = Seznamy N + Adresář s rolí „Objednávání“ (Adresář!M pomocný, Seznamy!AB auto, seznam_pracoviste_vys).
- Allowlist: + m.meskan@gmail.com (uživatel, vlastní trezor).
- Test UI: tools/e2e-kalendar.py s vymyšleným sešitem /tmp/zd-test/test_v21.xlsx (tvoří /home/claude/xlsfix/make_test.py), screenshoty /tmp/shots2.

## 9. 12. 2026 večer – nová role a přijetí lékaři
- Příručka: kapitola `content/kb/15-spoluprace.md` (@kat prijeti, 11 hesel: prace-navic, predstaveni-lekari, rozhovor-co-zdrzuje, rychle-vyhry,
  komunikace-lekar, namitky-lekaru, strom-lekar-odmita, spojenci, ukazat-prinos, sumpl-na-vsechno, beru-si-to-osobne); Akademie modul m-prijeti (9 otázek).
- Šablony: t-predstaveni, t-hotovo, t-diky, sms-ano-ne, c-lekar. Adresář: pole `collab` (Jak spolupracovat), import z Excelu ho nepřepíše.
- Deník přínosu `ui/prinos.js` (#/prinos, typ `win` {at, cat, text, minutes, patient}), karta na Dnes, měsíční shrnutí ke zkopírování / do e-mailu.

## 10. 12. 2026 – spolupráce v Adresáři
- Kontakt: stage ('' | zaciname | spolupracujeme | spojenec) + stageLog [{s, at}], channel (sms|email|osobne|telefon), style (kratce|detail), when, collab.
  Excel import tato pole nepřepisuje. Přehled „Spolupráce“ v Adresáři (počty, filtr, +N za 30 dní), v Deníku přínosu „lidí spolupracuje“.
- Šablony: Komu (z Adresáře) → stav, preference, rady ke kanálu, „Připomenout odeslání“ (NoteEditor), stručná verze (`short`) u 7 šablon lékařům, mailto/sms s adresou.
- Zámerně žádné hodnocení nálady/povahy (viz heslo spojenci → „Nálady a nálepky nezapisuj“).

## 10. 12. 2026 – hlídač lhůt, onkoboard, předávka, konec dne, ranní přehled, vývoj, UA/EN, průvodce
- `src/lhuty.js`: deadlinesOf/allDeadlines (1. kontakt prac. dny, staging, závěr MDT; limity z Excelu AR/AS/AT), mdtBoard + MDT_CHECK (typ `mdtprep`, id uuidFrom), morningText,
  computeAlerts (ranni @from, lhuty +30, mdt +60 den předem, priprava +120 den předem, konec @endOfDay), kpiByMonth, uuidFrom (stabilní UUID), dayId (typ `den`).
- `src/watcher.js`: položky typu `alert` {kind, date, title, remindAt, open} – jen budoucí časy, idempotentní; běží po odemčení, po změnách (2,5 s) a každou hodinu.
  buildPlan zahrnuje alerty; SW i aplikace u alertu ukazují title a otevírají `open`.
- Excel import navíc: 1. kontakt, limity, závěr MDT (jen ano/ne), dny do MDT, v limitu, „Čeká se na“; snap.has.kontakt1.
- UI: lhuty-ui.js (#/lhuty, karta Dnes, u pacienta), onkoboard.js (#/onkoboard, seznam podkladů, zprávy), predavka.js (#/predavka, tisk), konecdne.js (#/konec-dne),
  navod.js (#/navod, první kroky, lišta Novinky), prinos.js (Vývoj čísel), excel.js (termíny vyšetření → list Vyšetření), šablony UA/EN s poznámkou o kontrole překladu.
- Testy: /tmp/lt (fake store, 24 kontrol), /tmp/zd-test/all_test.py, push_alert.py.
- Oprava (10. 12.): vault_items a reminders mají klíč (user_id, id) – migrace 003. Pevná ID (nastavení) a vypočtená ID (alerty, mdtprep, den)
  jsou u všech uživatelů stejná; s klíčem jen podle id by druhý účet narazil na RLS a spadla by mu celá synchronizace.
  Klient posílá onConflict 'user_id,id' / 'user_id,item_id'; send-reminders (v2) označuje odeslané po uživatelích a jen splatné.
- Pojistky spuštění (10. 12., po hlášení „apka tuhne na Načítám…“ na telefonu):
  public/guard.js (obyčejný skript před app.js): chyba načtení skriptu → hned záchranná obrazovka; bez startu do 10 s → záchranná obrazovka
  s „Opravit načítání“ (odregistruje SW + smaže Cache Storage, IndexedDB nechá) a „Zkusit znovu“. localStorage zd-boot: pending/ok;
  když předchozí start zůstal pending (zamrznutí), běží bezpečný režim (bez hlídače a plánu upozornění, bez karet Lhůty/Konec dne, lišta
  „Spustit normálně“). OK se zapisuje 6 s po odemčení, při pagehide i při odchodu do pozadí.
  Safe (useErrorBoundary) v h.js: kolem celé aplikace, každé stránky (key = cesta) a nových karet na Dnes – spadlá část ukáže chybu.
  SW: při aktivaci nechá předchozí cache (starší maže), fetch hledá v aktuální a pak ve všech zd- cache.
  Řazení v nových modulech odolné vůči chybějícím hodnotám. Testy: /tmp/rep/tools/safety.py (spadlá karta, chybějící app.js, zamrznutí),
  upgrade.py (stará verze → nová se SW).

## 12. 12. 2026 – aplikace Zuzce tyká
- Zuzku aplikace oslovuje vždy v tykání. Pozdrav na Dnes (`greeting()` v util.js): Dobré ráno (do 10 h) / Ahoj (do 17 h) / Hezký večer.
  Pokyny v Příručce ve 2. osobě jednotného čísla („domluv se s ní“, ne „domluvte“).
- Vykání zůstává jen tam, kde Zuzka mluví nebo píše pacientům, rodinám a lékařům: věty v uvozovkách (Co říct, Otázky, Odpovědi) a Šablony.
