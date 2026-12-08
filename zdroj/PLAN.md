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
