# Pacient a komunikace
@kat pacient
Každodenní i nečekané situace s pacienty: informace, termíny, bariéry, hranice.

## Rozcestník: Komu smím po telefonu co říct
@id strom-telefon-informace
@typ strom
@pilne 2
@klic telefon, informace, kdo volá, ověření, totožnost, smím říct, mlčenlivost, příbuzný volá
> Po telefonu nikdy nevíš jistě, kdo volá. Nejdřív ověř, kdo to je a jestli smí informace dostat.
? start | Kdo volá?
- Pacient sám → overit
- Příbuzný nebo známý → [[rodina-chce-info]]
- Lékař nebo jiné pracoviště → lekar
- Policie, úřad, novinář, pojišťovna → [[policie]]
? overit | Jsi si jistá, že je to pacient? (zná datum narození a údaje, které jsou v NIS; volá z čísla v dokumentaci)
- Ano → pacient
- Ne → zpet
! pacient | Smíš organizační informace
Termíny, místa, přípravu, kdo se ozve. Výsledky, diagnózu a prognózu sděluje lékař: [[hranice-role]].
! zpet | Zavolej zpátky
Řekni: „Kvůli ochraně vašich údajů vám zavolám zpátky na číslo, které máme v dokumentaci.“ Pak zavolej na číslo z NIS. Podrobně: [[telefon-identita]].
! lekar | Kolega zdravotník
Ověř, že jde o pracoviště, které se na péči podílí (zavolej zpátky přes spojovatelku {{ustredna}} nebo na známé číslo). Předávej jen to, co pro péči potřebuje.

## Pacient chce znát výsledky po telefonu
@id chce-vysledky
@pilne 1
@krok podklady, mdt
@klic výsledky, histologie, výsledek biopsie, CT výsledek, jak to dopadlo, co ukázalo, zpráva
@viz hranice-role, ma-rakovinu-otazka, chce-lekare-hned
> Výsledek smí vysvětlit jen lékař. Ty můžeš říct, jestli už je hotový a kdy ho s pacientem lékař probere.

### Postup
1. Ověř totožnost: [[telefon-identita]].
2. Podívej se, jestli je výsledek v NIS. Neotvírej ho s pacientem a nečti z něj.
3. Řekni, jestli je, nebo není hotový, a kdy a jak ho probere lékař.
4. Když čeká dlouho, domluv s lékařem termín telefonátu nebo konzultace a dej pacientovi jasný čas.

### Co říct
- „Výsledek už je hotový. Aby vám ho někdo správně vysvětlil, probere ho s vámi lékař. Zavolá vám ve středu odpoledne.“
- „Výsledek ještě není. Obvykle trvá…, hned jak bude, dám vědět lékaři.“

### Nedělej
- Neříkej „je to v pořádku“ ani „není to dobré“, i když to ze zprávy poznáš.
- Neposílej zprávy e-mailem bez pokynu lékaře.

## „Mám rakovinu?“ – a lékař to ještě neřekl
@id ma-rakovinu-otazka
@pilne 1
@krok den0, podklady
@klic mám rakovinu, je to zhoubné, nádor, rakovina, diagnóza, co mi je, onkologie, proč onkoboard
@viz hranice-role, chce-vysledky, plac-sok
> Neodpovídej ano ani ne. Vysvětli, proč se vyšetřuje, a zajisti, ať s ním lékař brzy mluví.

### Postup
1. Zjisti, co už ví: „Co vám řekl lékař?“
2. Vysvětli svou roli a proč jsi se ozvala: „Lékař chce, aby se vše vyšetřilo rychle a nic se nezdrželo.“
3. Na diagnózu odkaž na lékaře a domluv rozhovor co nejdřív.
4. Dej lékaři vědět, že se pacient ptá a co ho trápí.

### Co říct
- „Na to vám přesně odpoví lékař. Já vám pomůžu, aby vyšetření proběhla co nejdřív a abyste měl odpovědi brzy.“
- „Rozumím, že nejistota je těžká. Domluvím, ať s vámi lékař mluví co nejdřív.“

### Nedělej
- Neříkej „to nic nebude“ a nelži. Neříkej ani „je to rakovina“, i když to tak vypadá.

## „Kolik mi zbývá?“ – otázky na prognózu
@id prognoza
@pilne 1
@klic prognóza, kolik mi zbývá, zemřu, přežití, vyléčení, šance, jak dlouho, budu žít
@viz hranice-role, mluvit-o-smrti, psychoonkolog-kdy
> Prognózu nesděluješ. Za otázkou je ale strach. Ten můžeš vyslechnout.

### Postup
1. Neuhýbej hned. Zeptej se: „Co vás teď nejvíc trápí?“
2. Vyslechni ho a uznej strach.
3. Vysvětli, že odpověď musí dát lékař, protože záleží na mnoha výsledcích. Nabídni, že otázku lékaři předáš.
4. Domluv rozhovor s lékařem, případně paliativní tým {{paliativa}} nebo psychologa.

### Co říct
- „Je to velmi důležitá otázka a zaslouží si přesnou odpověď od lékaře. Mám mu ji předat, aby ji s vámi probral?“

## Pacient chce hned mluvit s lékařem
@id chce-lekare-hned
@pilne 2
@klic chci lékaře, chci mluvit s doktorem, doktor, hned, okamžitě, přepojte mě, nikdo mi nic neřekne
@viz strom-zle-telefon, lekar-nereaguje, sbar
> Zjisti, proč to spěchá. Zdravotní problém řeš podle rozcestníku, ostatní předej lékaři s jasným termínem.

### Postup
1. Zeptej se: „Co se stalo? Je vám teď zle?“ Při potížích: [[strom-zle-telefon]].
2. Když jde o otázky k výsledkům nebo plánu: sepiš je a předej lékaři ([[sbar]]).
3. Pacientovi řekni realisticky, kdy se mu lékař ozve. Neslibuj „hned“, když to nevíš.
4. Dej si upomínku a ověř, že se lékař ozval. Když ne: [[lekar-nereaguje]].

### Co říct
- „Lékař je teď na sále / u pacientů. Napíšu mu vaše otázky a domluvím, kdy vám zavolá. Ozvu se vám do…“

## Nesouhlasí s plánem nebo chce druhý názor
@id nesouhlasi-druhy-nazor
@pilne 1
@krok mdt, plan
@klic druhý názor, jiný lékař, nesouhlasí, nevěří, konzultace jinde, jiná nemocnice
@viz jina-nemocnice, dokumentace-nahlizeni
> Druhý názor je právo pacienta. Pomoz mu, aby kvůli tomu neztratil čas.

### Postup
1. Vyslechni, s čím nesouhlasí, a předej to lékaři. Často pomůže další rozhovor.
2. Když chce druhý názor: dej vědět lékaři a pomoz zajistit kopie zpráv a snímků ([[dokumentace-nahlizeni]], [[externi-snimky]]).
3. Domluv, jak se pacient vrátí, pokud bude chtít pokračovat u vás.
4. Upozorni lékaře, pokud hrozí, že odklad bude medicínsky riskantní.

### Zapiš
- Excel: poznámka „druhý názor“, případně Stav případu Pozastavený s důvodem.

## Odmítá vyšetření nebo léčbu
@id odmita-lecbu
@pilne 2
@klic odmítá, nechce, revers, negativní revers, nesouhlasí, odmítnutí léčby, odmítá operaci, odmítá chemoterapii
@viz informovany-souhlas, strach-odklada, alternativni-lecba
> Pacient má právo odmítnout. Musí se ale rozhodovat informovaně: vysvětlení a podpis odmítnutí (revers) zajišťuje lékař.

### Postup
1. Zeptej se na důvod (strach, zkušenost, doprava, peníze, víra) a řeš, co je řešitelné.
2. Dej vědět ošetřujícímu lékaři. Ten s pacientem promluví a případně sepíše revers.
3. Nabídni psychologickou podporu a rozhovor s blízkými.
4. Respektuj rozhodnutí. Řekni pacientovi, že se může kdykoli vrátit.

### Nedělej
- Nepřemlouvej, nestraš a nevyčítej.

### Zapiš
- Excel: Stav případu podle domluvy s lékařem (Pozastavený / Uzavřený, důvod). Kontakt: Eskalováno lékaři.

## Chce alternativní léčbu nebo „zázračný lék“
@id alternativni-lecba
@pilne 1
@klic alternativní léčba, přírodní léčba, homeopatie, bylinky, zázračný lék, internet, léčitel, vitamíny, konopí
@viz odmita-lecbu
> Nezesměšňuj. Doporuč, ať to probere s lékařem. Některé „přírodní“ přípravky ovlivňují léčbu.

### Postup
1. Zeptej se, co chce užívat nebo podstoupit a proč.
2. Řekni, že je důležité, aby o tom věděl lékař, protože se to může s léčbou ovlivňovat.
3. Předej informaci lékaři.
4. Když kvůli tomu odmítá standardní léčbu: [[odmita-lecbu]].

### Co říct
- „Chápu, že chcete pro sebe udělat maximum. Vezměte to prosím s sebou k lékaři, ať posoudí, jestli se to nebije s léčbou.“

## Stěžuje si na čekání
@id stiznost-cekani
@pilne 1
@klic čekání, dlouho, zdržení, nikdo se neozval, stížnost, proč to trvá, týdny, nervozita
@viz hnev, dlouhy-termin, stiznosti
> Čekání je pro pacienta nejhorší část. Zjisti, co přesně vázne, a dej konkrétní datum, kdy se ozveš.

### Postup
1. Vyslechni a omluv se za nepříjemnost (ne za kolegy).
2. Podívej se do Excelu, co chybí a proč (stav vyšetření, termíny).
3. Řekni, co uděláš dnes, a pak to udělej (urgence, náhradní termín).
4. Domluv konkrétní čas dalšího kontaktu a dodrž ho.
5. Když chce podat stížnost: [[stiznosti]].

### Co říct
- „Rozumím, že čekání je náročné. Podívám se, co přesně chybí, a ozvu se vám do zítřka do 12:00.“

## Nerozumí, co má dělat
@id nerozumi
@pilne 1
@klic nerozumí, nechápe, zmatený z informací, přeplněný, zapomíná, příprava, pokyny
@viz teach-back, demence, jazykova-bariera
> Méně informací a jasněji. Ověř porozumění tím, že pacient zopakuje, co udělá.

### Postup
1. Řekni najednou nejvýš 3 věci.
2. Použij jednoduchá slova, žádné zkratky.
3. Požádej ho, ať zopakuje, co udělá: [[teach-back]].
4. Pošli to i písemně (SMS, e-mail, papír) a nabídni zapojení blízkého, pokud souhlasí.

## Nemluví česky
@id jazykova-bariera
@pilne 2
@klic cizinec, jazyk, nemluví česky, angličtina, ukrajinština, tlumočník, překlad, nerozumí
@viz tlumocnik, cizinec-pojisteni, tlumoci-rodina
> U důležitých informací zajisti tlumočníka. Překladač v telefonu stačí jen na organizační drobnosti.

### Postup
1. Zjisti jazyk a jestli má někoho, kdo tlumočí.
2. Pro hovory s lékařem (diagnóza, souhlas) zajisti profesionálního tlumočníka {{tlumoc}}: [[tlumocnik]].
3. Organizační věci (termín, místo) můžeš poslat písemně a přeložit překladačem. Pošli i česky, ať to může ukázat na místě.
4. Dej vědět pracovištím, kam jde, že bude potřeba tlumočení.

### Nedělej
- Nenech tlumočit děti pacienta: [[tlumoci-rodina]].

## Neslyšící, nedoslýchavý nebo nevidomý pacient
@id neslysici-nevidomy
@pilne 2
@klic neslyšící, nedoslýchavý, hluchý, znakový jazyk, nevidomý, slabozraký, zrak, sluch, handicap
@viz tlumocnik, volat-155
> Zeptej se, jaký způsob komunikace mu vyhovuje, a podle toho ho použij u všech kroků.

### Postup
1. Zeptej se pacienta nebo blízkého: SMS, e-mail, tlumočník znakového jazyka, větší písmo, hovor nahlas?
2. Zapiš si preferovaný způsob do poznámky a dej vědět pracovištím.
3. Neslyšícím posílej informace písemně. Na důležité rozhovory zajisti tlumočníka znakového jazyka {{tlumoc}}.
4. Nevidomým čti důležité informace nahlas a ověř porozumění. Pomoz s orientací v areálu (doprovod).

### Tip
- Neslyšící mohou v tísni poslat SMS na 112, 155 nebo 158 nebo použít aplikaci Záchranka. Policie má i SMS linku pro neslyšící 603 111 158.

## Pacient s demencí nebo zhoršenou pamětí
@id demence
@pilne 2
@klic demence, Alzheimer, paměť, zapomíná, zmatený, kognitivní porucha, starší pacient, nepamatuje si
@viz opatrovnik, nerozumi, zmateny-clovek
> Mluv s pacientem s respektem a zapoj pečující osobu (se souhlasem pacienta nebo jeho zástupce). Všechno dávej písemně.

### Postup
1. Mluv přímo k pacientovi, pomalu, jednu věc najednou.
2. Zjisti, kdo o něj pečuje a jestli je určený k informacím ([[urcene-osoby]]) nebo je opatrovník ([[opatrovnik]]).
3. Termíny posílej i pečující osobě a den předem připomeň.
4. Zajisti doprovod na vyšetření. Bez doprovodu mohou vyšetření selhat.
5. Lékaři dej vědět, pokud se zdá, že pacient nerozumí tomu, k čemu dává souhlas.

## Pacient s opatrovníkem nebo omezenou svéprávností
@id opatrovnik
@pilne 2
@klic opatrovník, opatrovnictví, svéprávnost, omezená svéprávnost, zákonný zástupce, soud, podpůrné opatření
@viz svepravnost, demence
> Kdo rozhoduje a kdo dostává informace, vyplývá z rozhodnutí soudu. Kopie má být v dokumentaci.

### Postup
1. Zjisti, kdo je opatrovník, a ověř, že rozhodnutí soudu je v NIS. Když není, požádej o kopii.
2. Domlouvej termíny s pacientem i opatrovníkem.
3. Souhlas s výkony řeší lékař s pacientem a opatrovníkem.
4. Při nejasnostech se obrať na sociální pracovnici {{socialni}} nebo právní oddělení {{pravni}}.

## Nedaří se pacienta zastihnout
@id nedovolano
@pilne 2
@krok den0, podklady
@klic nedovolám se, nebere telefon, nedostupný, nedovoláno, nereaguje, nevrací hovory, nezvedá
@viz nedostavil, pacient-se-ztratil, bez-domova
> Zkus to víckrát v různé časy a různými cestami. Po neúspěchu informuj lékaře a hledej přes praktického lékaře.

### Postup
1. Volej 3× v různých dnech a časech (ráno, odpoledne). Nech vzkaz bez citlivých informací.
2. Pošli SMS: „Dobrý den, volá koordinátorka z FN Motol kvůli vašemu objednání. Ozvěte se mi prosím na číslo…“
3. Ověř v NIS jiné číslo nebo kontaktní osobu, se kterou smíš mluvit.
4. Zkus praktického lékaře nebo odesílajícího lékaře.
5. Po 5 pracovních dnech bez kontaktu informuj ošetřujícího lékaře a domluv se s ním, zda poslat dopis.

### Co říct do vzkazu
- „Dobrý den, tady Zuzana Meškanová z FN Motol, voláme kvůli vašemu objednání. Zavolejte mi prosím na …“ (bez diagnózy a slova „onkologie“).

### Zapiš
- Každý pokus: Kontakty, Výsledek Nedovoláno. Důvod zpoždění: Pacient nedostupný / odložil.

## Pacient nepřišel na vyšetření
@id nedostavil
@pilne 2
@krok podklady
@klic nepřišel, nedostavil, zmeškal, nedorazil, absence, no-show, vynechal
@viz nedovolano, strach-odklada, daleko-bydli
> Zjisti důvod (zapomněl, strach, doprava, nemoc) a hned zajisti náhradní termín. U fast-tracku dej vědět lékaři ještě dnes.

### Postup
1. Ještě týž den zavolej pacientovi: „Chtěla jsem se ujistit, že jste v pořádku.“
2. Zjisti důvod a řeš ho ([[strach-odklada]], [[doprava-zds]], [[daleko-bydli]]).
3. Domluv nový termín s pracovištěm a pacientovi ho potvrď písemně.
4. U fast-tracku nebo opakované absence informuj lékaře.

### Zapiš
- Vyšetření: Stav zpět na Objednáno s novým termínem. Důvod zpoždění: Pacient nedostupný / odložil.

## Ruší nebo chce přesunout termín
@id rusi-termin
@pilne 1
@krok podklady
@klic zrušit termín, přeobjednat, posunout, přesunout, nemůže přijít, jiný termín
@viz dovolena, strach-odklada
> Přeobjednej co nejdřív. Když chce posunout o hodně, zjisti proč a u důležitých případů dej vědět lékaři.

### Postup
1. Zjisti důvod a jak dlouhý odklad chce.
2. Domluv s pracovištěm nejbližší možný náhradní termín.
3. Když odklad ohrožuje lhůty (fast-track, pankreas), dej vědět lékaři.
4. Termín uvolni včas, ať ho dostane jiný pacient.

## Chce během vyšetřování odjet nebo na dovolenou
@id dovolena
@pilne 1
@krok podklady, mdt
@klic dovolená, odjet, cestovat, zahraničí, prázdniny, svatba, pracovní cesta, po návratu
@viz rusi-termin, prace-behem-lecby
> Pacient rozhoduje o svém čase. Lékař mu ale musí říct, jestli odklad nevadí.

### Postup
1. Zjisti termín odjezdu a návratu.
2. Zkus naplánovat vyšetření před odjezdem.
3. Když se to nedá, dej vědět lékaři a nech ho posoudit, jestli odklad nevadí.
4. Naplánuj termíny hned po návratu a dej si upomínku.

## Chce přejít do jiné nemocnice
@id jina-nemocnice
@pilne 1
@klic jiná nemocnice, blíž domovu, přechod, převzetí, jinde, chce jinam, překlad péče
@viz nesouhlasi-druhy-nazor, externi-snimky
> Pacient má svobodnou volbu poskytovatele. Pomoz, aby předání bylo rychlé a nic se neztratilo.

### Postup
1. Zjisti, kam chce a proč (doprava, důvěra, rodina).
2. Dej vědět ošetřujícímu lékaři. Předání a zprávu domluví lékař s lékařem.
3. Pomoz zajistit kopie výsledků a snímků pro nové pracoviště.
4. Ověř, že nové pracoviště má termín, a pak případ uzavři.

### Zapiš
- Stav případu Uzavřený, důvod „Péče jinde“ a kam.

## Bydlí daleko a cesty ho vyčerpávají
@id daleko-bydli
@pilne 1
@krok podklady
@klic daleko, dojíždění, cesta, doprava, vyčerpání, mimo Prahu, venkov, bez auta
@viz doprava-zds, ubytovani
> Spoj vyšetření do jednoho dne a zajisti dopravu nebo ubytování, pokud na ně má nárok.

### Postup
1. Zkus naplánovat vyšetření na stejný den, ve vhodném pořadí (zeptej se pracovišť na přípravu).
2. Zeptej se lékaře, jestli má pacient nárok na dopravu sanitkou: [[doprava-zds]].
3. Nabídni pomoc s ubytováním: [[ubytovani]].
4. Pošli přesný plán dne: kde, kdy, mezi čím je čas na jídlo.

## Je vulgární nebo ponižující
@id vulgarni
@pilne 2
@klic vulgární, nadává, uráží, ponižuje, sprostý, rasistické poznámky, neuctivý
@viz agresivni-pacient, obtezovani, agrese-telefon
> Respekt platí oběma směry. Jednou ho upozorni, pak rozhovor ukonči.

### Postup
1. Řekni klidně: „Chci vám pomoct, ale takhle se mnou mluvit nemůžete.“
2. Když pokračuje, ukonči rozhovor a domluv jiný čas nebo přes kolegu.
3. Zapiš, co se stalo, a řekni to nadřízené.

## Nabízí dárek nebo peníze
@id dar-uplatek
@pilne 1
@klic dárek, peníze, úplatek, odměna, bonboniéra, víno, obálka, poděkování, všimné
@viz dekuje
> Malá pozornost jako poděkování je jiná než peníze nebo dar za „přednost“. Peníze a dary za výhody vždy odmítni.

### Postup
1. Peníze, obálku, dárkové poukazy a cokoli „aby to šlo rychleji“ zdvořile odmítni.
2. Drobnou pozornost (květina, bonboniéra) po skončení péče se řiď pravidly nemocnice. Když si nejsi jistá, odmítni nebo se poraď s nadřízenou.
3. Když pacient trvá, navrhni dar nadačnímu fondu nemocnice nebo pacientské organizaci.

### Co říct
- „Moc si vážím, že na mě myslíte. Peníze ale přijmout nemůžu. Nejvíc mě potěší, když vám to tu pomůže.“

## Chce tvé soukromé číslo nebo přátelství na sítích
@id soukromy-kontakt
@pilne 1
@klic soukromé číslo, mobil, Facebook, Instagram, přátelství, sociální sítě, WhatsApp, osobní kontakt
@viz hranice-domu, casto-vola
> Komunikuj jen přes pracovní kanály. Chrání to tebe, pacienta i jeho údaje.

### Co říct
- „Ráda vám pomůžu, ale jen přes pracovní telefon a e-mail. Tam mě najdete vždy v pracovní době.“

### Tip
- Na pracovním mobilu měj nastavený vzkaz se zástupem, když jsi mimo.

## Volá mnohokrát denně
@id casto-vola
@pilne 1
@klic volá často, pořád volá, opakované hovory, úzkostný, otravuje, desetkrát denně
@viz panika, psychoonkolog-kdy, deprese-signaly
> Časté volání bývá úzkost. Pomůže pravidelný domluvený kontakt a nabídka psychologické podpory.

### Postup
1. Zeptej se, co ho nejvíc trápí. Jestli jde o nové příznaky, předej lékaři.
2. Domluv pravidelný čas kontaktu („Zavolám vám každé úterý v 10.“) a dodrž ho.
3. Dej mu písemný přehled termínů a kontakt pro akutní potíže.
4. Nabídni psychologickou podporu: [[psychoonkolog-kdy]].
5. Když to zatěžuje tvůj provoz, poraď se s nadřízenou.

## Známá osoba (VIP) nebo zaměstnanec nemocnice
@id vip
@pilne 2
@klic VIP, celebrita, známá osoba, politik, zaměstnanec, kolega jako pacient, sportovec
@viz media, mlcenlivost, zvedavy-kolega
> Mlčenlivost je stejná pro všechny, ale u známých lidí a kolegů je větší riziko zvědavosti. Chraň jejich údaje ještě pečlivěji.

### Postup
1. Do e-mailů a poznámek dávej jen kód pacienta.
2. Neotvírej dokumentaci, kterou nepotřebuješ. Přístupy se kontrolují.
3. Dotazy médií předej tiskovému oddělení: [[media]].
4. Kolegy, kteří se vyptávají, slušně odmítni: [[zvedavy-kolega]].

## Pacient je tvůj známý nebo příbuzný
@id znamy
@pilne 1
@klic známý, příbuzný, kamarád, soused, střet zájmů, osobní vztah
@viz mlcenlivost
> Rodina a přátelé si zaslouží profesionální péči, ne protekci. Zvaž předání kolegovi.

### Postup
1. Řekni to nadřízené a domluv se s ní, jestli případ převezme kolega.
2. Doma ani mezi přáteli o případu nemluv, ani když se ptají.
3. Nepouštěj ho dopředu před ostatní.

## Chce nahrávat hovor nebo natáčet
@id nahrava
@pilne 1
@klic nahrávání, natáčení, nahrává, video, mobil, záznam rozhovoru, fotí
@viz informovany-souhlas
> Nahrávání vlastního rozhovoru (např. aby si pacient pamatoval, co mu lékař řekl) se obecně nezakazuje. Nesmí se ale natáčet jiní pacienti a zveřejňovat bez souhlasu.

### Postup
1. Když chce nahrávat, aby si zapamatoval informace, můžeš nabídnout i písemné shrnutí.
2. Upozorni, že nesmí natáčet jiné pacienty a personál bez souhlasu.
3. Když se cítíš nepříjemně nebo jde o konflikt, poraď se s nadřízenou nebo právním oddělením {{pravni}}.

## Pacientka je těhotná nebo kojí
@id tehotna
@pilne 2
@oblast prs
@klic těhotná, těhotenství, kojí, kojení, gravidita, miminko, porod
@viz fertilita
> Těhotenství mění, která vyšetření a léčba jsou možné. Lékař o něm musí vědět hned.

### Postup
1. Hned dej vědět ošetřujícímu lékaři.
2. Upozorni všechna pracoviště, kam je pacientka objednaná (zobrazovací vyšetření).
3. Zapiš do poznámky (bez dalších detailů) a ohlídej, aby se informace nikde neztratila.

## Mladý pacient (studium, malé děti, práce)
@id mlady-pacient
@pilne 1
@klic mladý, student, malé děti, práce, kariéra, plodnost, mladá žena
@viz fertilita, genetika, deti-pacienta, pece-o-zavisle
> Mladí pacienti řeší plodnost, děti, práci a peníze. Na plodnost se musí myslet ještě před léčbou.

### Postup
1. Upozorni lékaře na otázku plodnosti, pokud ještě nezazněla: [[fertilita]].
2. Zeptej se na děti a hlídání: [[pece-o-zavisle]].
3. Nabídni podporu: Bellisky (mladé ženy s rakovinou prsu), Amelie, psycholog.
4. Pomoz s potvrzeními pro školu nebo zaměstnavatele: [[potvrzeni]].

## Pacient bez domova nebo bez telefonu
@id bez-domova
@pilne 2
@klic bez domova, bezdomovec, nemá telefon, nemá adresu, ubytovna, sociální situace
@viz socialni-pracovnice-kdy, nedovolano
> Bez kontaktu se pacient snadno ztratí. Domluv pevné body a zapoj sociální pracovnici hned.

### Postup
1. Domluv s pacientem, kde a kdy ho zastihneš (sociální služba, ubytovna, osoba blízká).
2. Termíny dávej písemně a domluv osobní připomenutí (např. přes azylový dům).
3. Zapoj sociální pracovnici {{socialni}} (ubytování, doklady, pojištění).
4. Zvaž s lékařem, zda nespojit vyšetření do hospitalizace.

## Cizinec, nejasné pojištění nebo samoplátce
@id cizinec-pojisteni
@pilne 2
@klic cizinec, pojištění, samoplátce, nepojištěný, EHIC, evropský průkaz, cestovní pojištění, Ukrajinci, platba
@viz jazykova-bariera, pojistovna-neschvalila
> Pojištění ověř hned na začátku. Neplacená péče může zastavit vyšetření v půlce.

### Postup
1. Zjisti, jak je pacient pojištěný: česká zdravotní pojišťovna, evropský průkaz (EHIC), smluvní pojištění, nebo samoplátce.
2. Ověř to s příjmem nebo registrací pacientů {{prijem}}.
3. U nejasností zapoj sociální pracovnici {{socialni}} a dej vědět lékaři.
4. Zapiš pojišťovnu do Excelu (Samoplátce / cizinec).

## Pacient ve vazbě nebo ve výkonu trestu
@id vezen
@pilne 1
@klic vězeň, vazba, výkon trestu, eskorta, věznice, Vězeňská služba
@viz mlcenlivost
> Termíny se domlouvají s Vězeňskou službou (eskorta). Zdravotní informace patří jen tam, kam je zákon dovoluje.

### Postup
1. Kontakt a termíny domlouvej se zdravotnickým zařízením věznice nebo Vězeňskou službou.
2. Termín a místo nesděluj nikomu dalšímu (bezpečnost).
3. Počítej s delší přípravou eskorty. Plánuj s rezervou.

## Dozvíš se, že pacient zemřel
@id zemrel-pacient
@pilne 2
@klic zemřel, úmrtí, smrt pacienta, zemřela, umřel, exitus
@viz pozustali, smutek-umrti
> Rychle zastav vše, co by rodinu zbytečně zraňovalo (pozvánky, SMS, telefonáty), a dej vědět týmu.

### Postup
1. Ověř informaci v NIS nebo u lékaře.
2. Dej vědět ošetřujícímu lékaři a pracovištím, kam byl pacient objednaný. Zruš termíny.
3. Vypni upomínky a připomínky v Zápisníku.
4. V Excelu: Stav případu Uzavřený, důvod úmrtí.
5. Když volá rodina: [[pozustali]].
6. Dopřej si chvilku: [[smutek-umrti]].

## Pacient děkuje a chce se rozloučit
@id dekuje
@pilne 0
@klic děkuje, poděkování, rozloučení, vděčnost, pochvala, děkovný dopis
@viz dar-uplatek
> Poděkování si užij. Když přijde písemně, pošli ho dál, ať o něm ví i tým.

### Tip
- Děkovné dopisy předej nadřízené. Nemocnice je ráda zveřejňuje (se souhlasem pisatele).
- Ulož si je pro těžké dny.

## Jak vést telefonát s pacientem
@id telefonat-struktura
@typ navod
@pilne 0
@klic telefonát, hovor, struktura, scénář, jak volat, představení, telefon
@viz prvni-kontakt, telefon-identita, teach-back
> Představ se, ověř totožnost, řekni důvod, domluv další krok a ověř porozumění.

### Postup
1. „Dobrý den, tady Zuzana Meškanová, koordinátorka z Chirurgické kliniky FN Motol. Mluvím s panem/paní…?“
2. Ověř totožnost (datum narození): [[telefon-identita]].
3. „Můžete teď mluvit? Zabere to asi 5 minut.“
4. Důvod hovoru jednou větou.
5. Hlavní informace (nejvýš 3) a co má pacient udělat.
6. „Zopakujete mi prosím, kdy a kam půjdete?“ [[teach-back]]
7. „Máte nějaké otázky? Kdyby cokoli, volejte mi na 224 434 116.“
8. Zapiš kontakt do Excelu.

## První kontakt s novým pacientem
@id prvni-kontakt
@typ navod
@pilne 1
@krok den0
@klic první kontakt, nový pacient, představení, první hovor, úvodní telefonát
@viz prvni-kontakt-2dny, telefonat-struktura, distres-teplomer
> Cílem je, aby pacient věděl, kdo jsi, co bude dál a že se má na koho obrátit.

### Postup
1. Představ se a vysvětli svou roli jednou větou: „Pomáhám pacientům, aby vyšetření proběhla rychle a na sebe navazovala.“
2. Zjisti, co pacient ví od lékaře (nic neopravuj, jen poslouchej).
3. Ověř kontakty: telefon, e-mail, komu smíš informace sdělovat ([[urcene-osoby]]).
4. Zeptej se na překážky: doprava, práce, děti, jazyk, sluch, zdravotní omezení.
5. Řekni další krok a kdy se ozveš.
6. Nech kontakt: linka 4116, e-mail, kancelář Stážovna.
7. Zapiš do Excelu: první kontakt, Kontakty (Důvod: Informace o dalším postupu).

### Co říct
- „Budu vás provázet do doby, než lékaři na společné poradě navrhnou léčbu. Kdykoli nebudete vědět, kam dál, zavolejte mi.“
