# Den 0 → MDT → předání
@kat proces
Tvoje hlavní práce: požadavky, vyšetření, onkoboard a předání k léčbě. Co dělat, když se něco zadrhne.

## Rozcestník: Přišel požadavek – co s ním
@id strom-den0
@typ strom
@pilne 1
@krok den0
@klic požadavek, žádost, nový pacient, den 0, přijetí, e-mail od lékaře, koordinace
> Rychlá kontrola, než pacienta zapíšeš a začneš.
? start | Přišel z pracovní adresy @fnmotol.cz nebo od lékaře, kterého znáš?
- Ano → oblast
- Ne, soukromá nebo neznámá adresa → [[pozadavek-overeni]]
- Ústně (chodba, telefon) → [[pozadavek-osobne]]
- Píše přímo pacient → [[pozadavek-od-pacienta]]
? oblast | Jde o prs, kolorektum nebo pankreas?
- Ano → udaje
- Ne, jiná diagnóza → [[pozadavek-jina-dg]]
? udaje | Má požadavek oblast, co je potřeba zařídit, naléhavost a kontakt na pacienta?
- Ano → zapsat
- Něco chybí → [[neuplny-pozadavek]]
! zapsat | Zapiš a začni
1. Zapiš pacienta do listu programu a vyplň den 0 (datum písemné žádosti).
2. Pankreas = fast-track vždy. Jinde podle lékaře: [[fast-track]].
3. Odpověz lékaři, že žádost máš a kdy se ozveš pacientovi.
4. Do 2 pracovních dnů první kontakt: [[prvni-kontakt-2dny]].

## Požadavek nemá potřebné údaje
@id neuplny-pozadavek
@pilne 1
@krok den0
@klic neúplný, chybí údaje, chybí kontakt, nejasné, nevím co zařídit, doplnit požadavek
@viz strom-den0, email-lekari
> Doptej se hned a konkrétně. Den 0 platí od písemné žádosti. Dopisování údajů ho neposouvá.

### Postup
1. Odpověz lékaři ještě týž den a napiš přesně, co chybí (oblast, co zařídit, naléhavost, kontakt na pacienta).
2. Mezitím zapiš pacienta s poznámkou „čeká na doplnění“ a dej si upomínku na zítra.
3. Když se lékař neozve do 2 pracovních dnů, zavolej mu nebo se zastav: [[lekar-nereaguje]].

### Co napsat
- „Dobrý den, děkuji za žádost o koordinaci u pacienta MA-0xx. Aby se nic nezdrželo, potřebuji ještě: …“

## Požadavek z neznámé nebo soukromé adresy
@id pozadavek-overeni
@pilne 1
@krok den0
@klic soukromý e-mail, gmail, seznam, neznámý odesílatel, ověření, podvod, phishing, falešný požadavek
@viz phishing, sifrovany-email
> Požadavky přijímej jen z pracovních adres @fnmotol.cz nebo od ověřených lékařů. Údaje pacientů na soukromé adresy neposílej.

### Postup
1. Neotvírej přílohy a odkazy od neznámých odesílatelů: [[phishing]].
2. Když je odesílatel lékař (např. z jiné nemocnice), ověř ho telefonicky přes známé číslo nebo spojovatelku.
3. Odpověz bez údajů o pacientovi a požádej o zaslání z pracovní adresy.
4. Na soukromé adresy (gmail, seznam) údaje pacientů neposílej.

## Lékař zadá požadavek ústně na chodbě
@id pozadavek-osobne
@pilne 1
@krok den0
@klic ústně, na chodbě, osobně, telefonicky, zmínka, mezi dveřmi, ústní požadavek
@viz neuplny-pozadavek
> Ústní požadavek se snadno ztratí. Zapiš si ho hned a pošli lékaři krátký e-mail k potvrzení.

### Postup
1. Hned si zapiš do Zápisníku kód nebo iniciály, co zařídit a naléhavost.
2. Pošli lékaři e-mail: „Potvrzuji, že jste mě dnes požádal o koordinaci u pacienta… Je to tak?“
3. Den 0 = den potvrzení e-mailem (pokud se s lékařem nedohodneš jinak).

## Pacient se ozve sám, bez lékaře
@id pozadavek-od-pacienta
@pilne 1
@krok den0
@klic pacient sám, bez žádanky, bez lékaře, chce se objednat, samoobjednání, známý doporučil
@viz rodina-chce-info
> Koordinace začíná žádostí lékaře. Pacientovi pomoz najít cestu přes lékaře, neodmítej ho.

### Postup
1. Zjisti, co se děje a kdo ho dosud vyšetřoval.
2. Vysvětli, že potřebuje doporučení lékaře (praktický lékař, gynekolog, specialista).
3. Když má akutní potíže: [[strom-zle-telefon]].
4. Když už má doporučení k vám (žádanku), domluv mu termín v poradně (mamologická, proktologická).
5. Když jde o zjevně urgentní situaci (nález, který už lékař viděl), dej vědět garantovi a domluv s ním postup.

## Požadavek mimo tvé oblasti
@id pozadavek-jina-dg
@pilne 1
@krok den0
@klic jiná diagnóza, plíce, žaludek, játra, kůže, jiný orgán, mimo program, není moje oblast
@viz mapa-lidi
> Pacienta neodmítej. Pomoz lékaři najít správnou cestu (jiná klinika, koordinátor jiného programu).

### Postup
1. Odpověz lékaři, že program pokrývá prs, kolorektum a pankreas.
2. Zjisti, kdo v nemocnici koordinuje danou diagnózu, a předej kontakt (nebo žádost se souhlasem lékaře přepošli).
3. Ověř, že si ji někdo převzal.

## Víc urgentních věcí najednou
@id urgentni-vic
@pilne 2
@klic priorita, priority, co dřív, nestíhám, víc věcí najednou, urgentní, přetížení, triáž úkolů
@viz pretizeni, lhuty, fast-track
> Nejdřív ohrožení zdraví, pak fast-track a lhůty v červené, pak ostatní. Když nestíháš, řekni to nahlas.

### Pořadí
1. Akutní zdravotní problém (volá pacient se zhoršením).
2. Fast-track a pankreas.
3. Semafor červený a termíny, které propadnou dnes nebo zítra (MDT, uvolněný termín).
4. Nové požadavky (první kontakt do 2 pracovních dnů).
5. Ostatní.

### Postup
1. Udělej si seznam na 5 minut. Ke každé věci napiš, co je první krok.
2. Co může udělat někdo jiný, deleguj nebo požádej o pomoc.
3. Když nestihneš něco důležitého, řekni to nadřízené dřív, než to propadne.

## Fast-track – kdy a jak
@id fast-track
@typ navod
@pilne 1
@krok den0
@klic fast-track, zrychlená cesta, urgentní, spěchá, priorita, pankreas, rychle
@viz lhuty, pankreas-rychlost
> Pankreas je vždy fast-track. U prsu a kolorekta o tom rozhoduje lékař. Platí kratší lhůty a vyšší priorita u každého kroku.

### Postup
1. Ve sloupci Fast-track nastav Ano (u pankreatu se vyplní samo).
2. Při objednávání řekni pracovištím, že jde o fast-track, a požádej o nejbližší termín.
3. Každý den zkontroluj, že se nic nezaseklo.
4. Když termín nevyhovuje, eskaluj hned: [[dlouhy-termin]].

## Histologie chybí nebo se zpožďuje
@id chybi-histologie
@pilne 2
@krok podklady, mdt
@klic histologie, biopsie, patologie, výsledek biopsie, čeká na histologii, chybí výsledek, zpoždění
@viz opakovat-biopsii, externi-snimky, podklady-mdt-nekompletni
> Bez histologie většinou nejde rozhodnout o léčbě. Zjisti, kde vzorek je a kdy bude výsledek.

### Postup
1. Ověř v NIS, kdy a kde byla biopsie provedena.
2. Biopsie u nás: zavolej na patologii {{patologie}} a zeptej se na stav a předpokládaný termín.
3. Biopsie jinde: vyžádej si výsledek (a případně bloky nebo skla, pokud je chce patolog) od odesílajícího pracoviště.
4. Když výsledek nebude včas na MDT, dej vědět lékaři a domluv přesun MDT.
5. Pacientovi řekni jen to, že výsledek ještě není a kdy se mu kdo ozve.

### Zapiš
- Vyšetření: stav Provedeno nebo Provedeno jinde – čeká na zaslání. Důvod zpoždění: Čeká na jiný výsledek / Administrativa.

## Chybí snímky nebo nejsou v PACS
@id chybi-snimky
@pilne 1
@krok podklady, mdt
@klic snímky, PACS, CT, MR, chybí snímky, obrazová dokumentace, nejsou vidět
@viz externi-snimky
> Na MDT musí být snímky vidět v PACS. Ověř to ještě den před poradou.

### Postup
1. Zkontroluj, že vyšetření proběhlo a je popsané.
2. Když je popis, ale snímky nejsou v PACS, kontaktuj radiologii {{zobraz}}.
3. Externí snímky: [[externi-snimky]].

## Snímky z jiné nemocnice
@id externi-snimky
@pilne 1
@krok podklady
@klic externí snímky, CD, DVD, jiná nemocnice, ePACS, import snímků, přenos snímků
@viz chybi-snimky, chybi-histologie
> Externí snímky si vyžádej hned na začátku. Přenos mezi nemocnicemi (např. ePACS) nebo import z CD chvíli trvá.

### Postup
1. Zjisti, kde a kdy bylo vyšetření provedeno.
2. Požádej pracoviště o elektronické odeslání snímků. Když pošlou CD, předej ho k importu {{pacs}}.
3. Ověř, že snímky jsou v PACS a že je k nim popis (zpráva).
4. Lékaři dej vědět, že jsou k dispozici.

## Vyšetření má termín za dlouho
@id dlouhy-termin
@pilne 2
@krok podklady
@klic dlouhý termín, čekací doba, kapacita, MR za měsíc, PET za týdny, nejbližší termín, urychlit
@viz lhuty, fast-track, jina-nemocnice-vysetreni
> Když termín ohrožuje lhůtu, hledej rychlejší cestu. Rozhodnutí o změně vyšetření patří lékaři.

### Postup
1. Zeptej se pracoviště na zrušené termíny a čekací listinu („když se něco uvolní“).
2. Uveď, že jde o onkologického pacienta, případně o fast-track.
3. Zjisti, jestli jiné pracoviště (i mimo Motol) nemá dřívější termín, a navrhni to lékaři.
4. Když nic nepomáhá, dej vědět lékaři. Ten může urgovat nebo změnit postup.

### Zapiš
- Důvod zpoždění: Kapacita pracoviště. Do poznámky zapiš, co jsi zkoušela.

## Vyšetření v jiné nemocnici
@id jina-nemocnice-vysetreni
@pilne 1
@krok podklady
@klic jiná nemocnice, externí vyšetření, PET jinde, vyšetření mimo Motol, výsledky odjinud
@viz externi-snimky, chybi-histologie
> U vyšetření jinde hlídej tři věci: žádanka, termín a výsledek zpět k nám.

### Postup
1. Žádanku vystaví lékař. Ověř, že ji pracoviště dostalo.
2. Pacientovi pošli přesné místo, čas a přípravu.
3. Domluv, jak se výsledek a snímky dostanou k nám.
4. Stav ve Vyšetřeních: Provedeno jinde – čeká na zaslání, dokud nepřijde výsledek.

## Ve zprávě je „něco navíc“
@id nahodny-nalez
@pilne 1
@krok podklady
@klic náhodný nález, něco navíc, další nález, jiný orgán, uzlina, ložisko, podezření, dovyšetřit
@viz hranice-role
> Nález nehodnotíš. Jen ohlídej, aby o něm lékař věděl a rozhodl, co dál.

### Postup
1. Když ve zprávě vidíš doporučení „dovyšetřit“, upozorni lékaře.
2. Pacientovi nic nevysvětluj. Na otázky odkaž na lékaře.
3. Když lékař indikuje další vyšetření, zapiš ho a objednej.

## Biopsii je potřeba opakovat
@id opakovat-biopsii
@pilne 1
@krok podklady
@klic opakovaná biopsie, nedostatečný vzorek, neprůkazné, rebiopsie, znovu biopsie
@viz chybi-histologie
> Opakovaná biopsie je pro pacienta zklamání. Vysvětlení dává lékař, ty zajistíš rychlý termín.

### Postup
1. Ověř s lékařem, kdo pacientovi vysvětlí, proč se biopsie opakuje.
2. Domluv co nejbližší termín.
3. Uprav plán MDT a lhůty.

## Pojišťovna neschválila vyšetření nebo lék
@id pojistovna-neschvalila
@pilne 1
@krok podklady, plan
@klic pojišťovna, revizní lékař, schválení, neschválila, úhrada, žádost o úhradu, §16, PET schválení
@viz cizinec-pojisteni
> O úhradě rozhoduje revizní lékař pojišťovny. Žádost a odvolání podává lékař. Ty hlídáš čas.

### Postup
1. Zjisti od lékaře, co pojišťovna neschválila a jestli se bude podávat nová žádost nebo odvolání.
2. Pomoz s podklady, o které lékař požádá.
3. Hlídej termín odpovědi a dej si upomínku.

## Předoperační vyšetření
@id predoperacni
@pilne 1
@krok plan
@klic předoperační, interní předoperační vyšetření, EKG, krevní testy, anesteziolog, způsobilost k operaci
@viz predani-chirurgie, leky-na-redeni
> Předoperační vyšetření obvykle zajišťuje praktický lékař nebo interna podle pokynů kliniky. Hlídej, aby bylo hotové včas a platné k datu operace.

### Postup
1. Zjisti od chirurgické ambulance, co přesně je potřeba a kdo to dělá.
2. Pacientovi dej seznam, termín, do kdy to musí mít, a kam výsledky přinést nebo poslat.
3. Připomeň léky na ředění krve: [[leky-na-redeni]].
4. Ověř týden před operací, že výsledky jsou k dispozici.

## Pacient bere léky na ředění krve
@id leky-na-redeni
@pilne 2
@krok podklady, plan
@klic ředění krve, antikoagulace, warfarin, Xarelto, Eliquis, Pradaxa, aspirin, Anopyrin, clopidogrel, biopsie, operace
@viz predoperacni
> Před biopsií a operací se léky na ředění krve často musí upravit. Rozhoduje lékař. Ty to jen včas zjistíš a nahlásíš.

### Postup
1. Při objednání na biopsii nebo operaci se zeptej: „Berete léky na ředění krve?“
2. Když ano, dej vědět lékaři a pracovišti výkonu. Pacientovi řekni, ať léky sám nevysazuje, dokud nedostane pokyn.
3. Ověř, že pacient pokyn od lékaře dostal a rozumí mu.

### Nedělej
- Neraď vysazení ani změnu dávky.

## Den před MDT nejsou podklady kompletní
@id podklady-mdt-nekompletni
@pilne 2
@krok mdt
@klic podklady, MDT, onkoboard, nekompletní, chybí, den před, příprava
@viz priprava-mdt, chybi-histologie, chybi-snimky, mdt-zruseno
> Den před MDT rozhodni s lékařem: doplnit do rána, projednat i tak, nebo přesunout. Nenech to na poslední chvíli.

### Postup
1. Projdi checklist: [[priprava-mdt]].
2. Co se dá doplnit do rána, urguj hned (patologie, radiologie, externí pracoviště).
3. Dej vědět lékaři, co chybí, a nech ho rozhodnout, jestli případ zůstane na programu.
4. Když se přesouvá, zapiš nový termín a pacientovi dej vědět, kdy se mu kdo ozve.

## Onkoboard se ruší nebo přesouvá
@id mdt-zruseno
@pilne 1
@krok mdt
@klic zrušené MDT, přesun MDT, svátek, onkoboard nebude, náhradní termín
@viz podklady-mdt-nekompletni, lhuty
> Najdi nejbližší náhradní termín a přepočítej, jestli to ohrožuje lhůty.

### Postup
1. Zjisti náhradní termín (organizace MDT {{mdt}}).
2. Přeplánuj pacienty a zapiš nové datum MDT.
3. U fast-tracku se zeptej lékaře, jestli není možná dřívější konzultace.
4. Pacientům, kteří čekají na výsledek MDT, dej vědět nový termín (bez obsahu).

## MDT vrátilo případ k doplnění
@id mdt-vraceno
@pilne 1
@krok mdt
@klic vráceno, doplnit staging, znovu MDT, opakované MDT, doplnit vyšetření
@viz krok-podklady
> Rozhodnutí „Doplnit staging a znovu MDT“ znamená nový malý cyklus: vyšetření, výsledky, nové MDT.

### Postup
1. V Excelu zapiš rozhodnutí MDT: Doplnit staging a znovu MDT.
2. Zjisti, která vyšetření lékaři chtějí, a zapiš je.
3. Objednej, sleduj a naplánuj nové MDT co nejdřív.
4. Pacientovi řekni, že je potřeba ještě vyšetření (důvod vysvětlí lékař).

## Závěr MDT nesedí s tím, co pacient slyšel
@id mdt-rozpor
@pilne 2
@krok plan
@klic rozpor, nesoulad, jiná informace, zmatek, lékař řekl něco jiného, nesrovnalost
@viz chce-lekare-hned, sbar
> Rozpor neřeš sama. Hned ho předej lékaři, ať pacient dostane jednu jasnou informaci.

### Postup
1. Pacientovi nic nevysvětluj ani neopravuj. Řekni: „Ověřím to s lékařem a ozvu se.“
2. Popiš lékaři rozpor věcně ([[sbar]]).
3. Domluv, kdo a kdy pacientovi informaci vysvětlí.

## Chybí zapsaný závěr MDT
@id mdt-chybi-zaver
@pilne 1
@krok plan
@klic závěr MDT, chybí zápis, není v NIS, nepodepsaný, zápis z onkoboardu
@viz krok-plan
> Bez zapsaného závěru nejde předat pacienta k léčbě. Urguj zápis ještě týž den.

### Postup
1. Zjisti, kdo zápis dělá a podepisuje.
2. Požádej o doplnění do NIS.
3. Do té doby nic nepředávej podle „ústního“ závěru, pokud to lékař výslovně neřekne.

## Předání na onkologii
@id predani-onkologie
@pilne 1
@krok plan
@klic předání, onkologie, neoadjuvance, chemoterapie, systémová léčba, Onkologická klinika, NOC, termín na onkologii
@viz krok-plan, chemoterapie
> Předání je hotové, až když onkologie o pacientovi ví, má podklady a pacient zná termín.

### Postup
1. Ověř, že lékař odeslal žádost nebo doporučení na onkologii {{onko}}.
2. Zkontroluj, že onkologie vidí závěr MDT a výsledky v NIS.
3. Zjisti termín první návštěvy a pošli ho pacientovi (místo, čas, co s sebou).
4. Do Zápisníku dej upomínku na den po termínu a ověř, že proběhl.
5. Excel: Předáno k léčbě – kam: Onkologie, a uzavři případ.

## Předání k operaci
@id predani-chirurgie
@pilne 1
@krok plan
@klic předání, operace, chirurgie, termín operace, hospitalizace, příjem k operaci
@viz predoperacni, leky-na-redeni
> Pacient potřebuje termín příjmu, předoperační vyšetření a jasné pokyny.

### Postup
1. Ověř, že je pacient zapsaný k operaci a zná termín příjmu.
2. Zkontroluj předoperační vyšetření: [[predoperacni]].
3. Pošli pokyny: kdy a kam přijít, co s sebou, léky.
4. Excel: Předáno k léčbě – kam: Chirurgie. Uzavři po potvrzení termínu.

## Pacient „vypadl“ ze systému
@id pacient-se-ztratil
@pilne 2
@klic ztratil se, zapomenutý, bez termínu, nikdo neví, propadl, visí, bez dalšího kroku
@viz nedovolano, krok-plan
> Každý otevřený pacient musí mít Další krok a Termín. Prázdné řádky jsou varování.

### Postup
1. Jednou týdně projdi otevřené pacienty bez dalšího kroku nebo s propadlým termínem.
2. U každého zjisti, co se děje (NIS, lékař, pacient).
3. Doplň další krok a termín. Když nejde zjistit nic, informuj lékaře.

### Tip
- Přehled v Excelu ukazuje pacienty, kteří potřebují pozornost. Začni den u něj.

## Kdy případ pozastavit a kdy uzavřít
@id pozastaveni
@pilne 1
@klic pozastavit, uzavřít, ukončit, pozastavený, uzavřený, stav případu, konec koordinace
@viz krok-plan, odmita-lecbu
> Pozastavený = čeká se na něco mimo tebe (pacient odložil, nemoc). Uzavřený = koordinace skončila.

### Pozastav, když
- pacient sám odložil vyšetření (dovolená, jiná nemoc),
- čeká na rozhodnutí (druhý názor, rozmýšlí si léčbu).
Vždy zapiš důvod a termín, kdy se ozveš.

### Uzavři, když
- je závěr MDT zapsaný a pacient je předaný k léčbě,
- pacient přešel jinam, odmítl péči, nebo zemřel.
Vždy vyplň důvod uzavření.

## Jak udělat první kontakt do 2 pracovních dnů
@id prvni-kontakt-2dny
@typ navod
@pilne 1
@krok den0
@klic první kontakt, 2 dny, dva pracovní dny, lhůta, nový pacient, zavolat
@viz prvni-kontakt, nedovolano
> První kontakt je slib pacientovi, že se o něj někdo stará. Udělej ho, i když zatím nemáš všechny informace.

### Postup
1. Den 0: dej si do Zápisníku upomínku na zítra dopoledne.
2. Zavolej podle [[prvni-kontakt]].
3. Nedovoláš se? Zkus jindy během dne, pošli SMS a postupuj podle [[nedovolano]].
4. Zapiš datum prvního kontaktu do Excelu.

## Příprava onkoboardu krok za krokem
@id priprava-mdt
@typ navod
@pilne 1
@krok mdt
@klic příprava MDT, onkoboard, checklist, podklady, seznam pacientů, program MDT
@viz podklady-mdt-nekompletni, krok-mdt
> Checklist pro den před MDT. Stejný pro každého pacienta.

### Postup
1. Pacient je přihlášený na program MDT (organizace {{mdt}}).
2. Histologie je v NIS (nebo je jasné, kdy bude).
3. Zobrazovací vyšetření jsou popsaná a snímky jsou v PACS.
4. Externí výsledky a snímky dorazily.
5. Laboratoř a další potřebné (podle oblasti) jsou hotové.
6. Lékař ví o všem, co chybí, a rozhodl, jestli případ zůstane na programu.
7. V Excelu je datum MDT a „Podklady na MDT kompletní“.

## Vykázání výkonu a zápis do Excelu
@id vykazovani
@typ navod
@pilne 0
@klic vykázání, výkon koordinace, vykázat, kód výkonu, Kontakty, zápis, evidence, Excel
@viz audit
> Co není zapsané, jako by se nestalo. Zapisuj každý kontakt hned, nejpozději do konce dne.

### Postup
1. Po každém kontaktu: Excel → Kontakty: datum, kód pacienta, kanál, s kým, důvod, výsledek, délka.
2. Když se výkon koordinace vykazuje, označ „Vykázán výkon koordinace = Ano“, až ho opravdu vykážeš.
3. Kontakty z aplikace (hovory, e-maily) přenes přes Excel → Exportovat řádky do Kontaktů.
4. Na konci týdne zkontroluj, že žádný výkon nechybí.

## Pacient se vrací s návratem nemoci
@id recidiva
@pilne 1
@krok sledovani
@klic recidiva, návrat nemoci, relaps, znovu, metastázy, progrese, vrací se
@viz krok-sledovani
> Návrat nemoci je nový případ s novým dnem 0. Pacient i rodina jsou často zasažení víc než poprvé.

### Postup
1. Počkej na žádost lékaře (nový den 0).
2. Vytvoř nový řádek (nový kód pacienta nebo podle pravidel tabulky) a do poznámky napiš odkaz na předchozí případ.
3. Při prvním kontaktu buď citlivá: [[plac-sok]], [[psychoonkolog-kdy]].
