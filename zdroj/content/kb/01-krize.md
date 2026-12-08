# Krize a první pomoc
@kat krize
Když jde o život nebo zdraví. Nejsi zdravotnice: tvým úkolem je rychle přivolat pomoc a do jejího příchodu udělat základní první pomoc.

## Rozcestník: Někomu je zle vedle tebe
@id strom-zle-osobne
@typ strom
@pilne 3
@klic zle, kolaps, omdlel, upadl, nedýchá, bezvědomí, zdravotní komplikace, první pomoc, pomoc
> Tři otázky a víš, co dělat. V budově volej resuscitační tým, venku nebo když nevíš číslo, volej 155.
? start | Reaguje na oslovení a zatřesení rameny?
- Ne → dycha
- Ano → vedomi
? dycha | Dýchá normálně? (Lapavé, nepravidelné vzdechy nejsou normální dech.)
- Ne, nebo si nejsem jistá → [[kolaps]]
- Ano → zotavovaci
? vedomi | Co vidíš?
- Křeče → [[zachvat-krece]]
- Nemůže dýchat, dusí se → [[duseni]]
- Silně krvácí → [[krvaceni]]
- Bolest na hrudi, dušnost → [[bolest-na-hrudi]]
- Pokleslý koutek, slabá ruka, nesrozumitelná řeč → [[mrtvice]]
- Je zmatený, potí se, třese (diabetik) → [[hypoglykemie]]
- Otok, vyrážka, dušnost po léku či jídle → [[alergie-anafylaxe]]
- Upadl → [[pad]]
- Je mu mdlo, bledne → [[mdloba]]
- Je zmatený, neví kde je → [[zmateny-clovek]]
! zotavovaci | Bezvědomí, ale dýchá
1. Volej pomoc: v budově resuscitační tým {{kpr}}, venku {{155}}.
2. Otoč ho do zotavovací polohy na bok, hlavu mírně zakloň, aby mohl dýchat.
3. Zůstaň u něj a průběžně kontroluj dech. Když přestane normálně dýchat, začni resuscitovat: [[kolaps]].

## Člověk nereaguje a nedýchá – resuscitace
@id kolaps
@pilne 3
@klic resuscitace, KPR, oživování, nedýchá, zástava, bezvědomí, kolaps, masáž srdce, AED, defibrilátor, srdeční zástava
@viz aed, volat-155, prvni-pomoc-zaklad
> Nereaguje a nedýchá normálně = začni hned stlačovat hrudník a volej pomoc. Každá minuta bez masáže snižuje šanci na přežití.

### Hned
1. Hlasitě zavolej o pomoc lidi kolem.
2. Volej: v budově resuscitační tým {{kpr}}, jinde {{155}}. Telefon dej na hlasitý odposlech, dispečer tě povede.
3. Pošli někoho pro AED (defibrilátor) a ať ho hned přinese: [[aed]].
4. Klekni si vedle něj, dlaně polož na střed hrudníku, propnuté ruce.
5. Stlačuj hrudník do hloubky 5–6 cm, rychlostí 100–120 za minutu (rytmus písně „Stayin’ Alive“).
6. Když umíš dýchání z úst do úst: 30 stlačení a 2 vdechy. Jinak jen stlačuj bez přestávky.
7. Jakmile dorazí AED, zapni ho a dělej, co říká. Pokračuj, dokud nepřevezme tým.

### Nedělej
- Nečekej, „jestli se to zlepší“. Lapavé vzdechy nejsou dýchání.
- Nepřestávej stlačovat kvůli kontrole tepu.
- Nesnaž se ho posadit ani mu dávat pít.

### Pak
- Zapiš si čas začátku a co se dělo. Tým se na to zeptá.
- Je normální, že se potom budeš třást nebo plakat. Řekni si o debriefing: [[po-tezke-situaci]].

### Tip
- Číslo resuscitačního týmu si zjisti hned první den a ulož ho v Nastavení → Důležitá čísla.

## Pacient omdlel nebo se mu dělá mdlo
@id mdloba
@pilne 2
@klic mdloba, omdlel, točí se hlava, bledne, slabost, kolaps, vasovagální, synkopa
@viz kolaps, pad
> Krátká mdloba bývá neškodná, ale u onkologického pacienta ji vždy předej zdravotníkovi.

### Hned
1. Pomoz mu lehnout si na záda, nebo aspoň posadit na zem, aby neupadl.
2. Zvedni mu nohy (na židli, tašku), uvolni těsné oblečení.
3. Zavolej sestru nebo lékaře z nejbližší ambulance. Když se nezačne do minuty probírat, jednej podle [[strom-zle-osobne]].
4. Po probrání ať zůstane ještě chvíli ležet a vstává pomalu.

### Nedělej
- Nenech ho odejít samotného domů ani řídit.
- Nedávej mu pít, dokud není plně při vědomí.

### Zapiš
- Událost zapiš a dej vědět ošetřujícímu lékaři. Pád nebo mdloba v nemocnici se hlásí jako nežádoucí událost: [[nezadouci-udalost]].

## Záchvat křečí
@id zachvat-krece
@pilne 3
@klic křeče, záchvat, epilepsie, epileptický záchvat, třese se, pěna u úst, cuká
@viz kolaps
> Chraň ho před zraněním, nic mu nedávej do úst a měř čas.

### Hned
1. Zavolej pomoc: v budově nejbližší zdravotník nebo {{kpr}}, venku {{155}}.
2. Odstraň z okolí ostré a tvrdé předměty, pod hlavu dej něco měkkého.
3. Podívej se na hodinky. Záchvat delší než 5 minut nebo opakovaný je akutní stav.
4. Po skončení křečí ho otoč do zotavovací polohy na bok a kontroluj dýchání.
5. Když po záchvatu nedýchá normálně, začni resuscitovat: [[kolaps]].

### Nedělej
- Nedrž ho násilím a nevkládej mu nic do úst (ani prsty, ani lžíci).
- Nedávej mu pít ani léky.

## Dusí se (zaskočilo mu)
@id duseni
@pilne 3
@klic dušení, zaskočilo, cizí těleso, nemůže dýchat, kašle, Heimlich, Heimlichův manévr
@viz kolaps
> Když může kašlat, ať kašle. Když nemůže kašlat ani mluvit, střídej 5 úderů mezi lopatky a 5 stlačení nadbřišku.

### Hned
1. Zeptej se: „Dusíte se?“ Když kašle a mluví, povzbuzuj ke kašli a zůstaň u něj.
2. Když nemůže kašlat ani mluvit: předkloň ho a dej až 5 silných úderů dlaní mezi lopatky.
3. Nepomůže-li to: stoupni si za něj, obejmi ho, pěst dej nad pupek a až 5× prudce stlač směrem dovnitř a nahoru.
4. Střídej 5 úderů a 5 stlačení. Volej {{155}} nebo {{kpr}}.
5. Když ztratí vědomí, opatrně ho polož na zem a začni resuscitovat: [[kolaps]].

### Pak
- Po stlačování nadbřišku ho vždy musí prohlédnout lékař.

## Silné krvácení
@id krvaceni
@pilne 3
@klic krvácení, krev, rána, tepna, krvácí, poranění, tlakový obvaz
@viz poraneni-jehlou
> Tlak přímo na ránu zastaví většinu krvácení. Chraň si ruce rukavicemi.

### Hned
1. Volej pomoc: nejbližší zdravotník, {{kpr}} nebo {{155}}.
2. Natáhni si rukavice (jsou v každé ambulanci). Když nejsou, použij igelit nebo látku.
3. Silně přitlač na ránu čistou látku nebo gázu a tlač, dokud nepřevezme zdravotník.
4. Když prosakuje, přidej další vrstvu a netahej tu první.
5. Ať si lehne, krvácející končetinu může mít výš.

### Nedělej
- Neodkrývej ránu, abys „zkontrolovala“, jestli už nekrvácí.

### Pak
- Pokud ti krev pacienta potřísnila kůži nebo oči: [[poraneni-jehlou]].

## Bolest na hrudi nebo náhlá dušnost
@id bolest-na-hrudi
@pilne 3
@klic bolest na hrudi, infarkt, dušnost, nemůže dýchat, tlak na hrudi, embolie, srdce
@viz kolaps, volat-155
> Bolest na hrudi nebo náhlá dušnost je vždy akutní. Nenech ho chodit a hned volej pomoc.

### Hned
1. Posaď ho nebo polož do polohy, ve které se mu nejlépe dýchá (často vsedě).
2. V budově zavolej nejbližšího lékaře nebo {{kpr}}. Venku nebo po telefonu volej {{155}}.
3. Zůstaň s ním, uvolni oblečení, otevři okno.
4. Když přestane reagovat a normálně dýchat, začni resuscitovat: [[kolaps]].

### Nedělej
- Nenech ho jít „na urgentní příjem“ pěšky samotného.
- Nedávej mu žádné léky sama od sebe.

## Příznaky mrtvice
@id mrtvice
@pilne 3
@klic mrtvice, CMP, cévní mozková příhoda, pokleslý koutek, ochrnutí, slabost ruky, porucha řeči, iktus
@viz volat-155
> Pokleslý koutek, slabá ruka nebo noha, nesrozumitelná řeč = volej hned. Důležitý je čas, kdy příznaky začaly.

### Hned
1. Poznávej rychle: ať se usměje (pokleslý koutek?), zvedne obě ruce (jedna klesá?), zopakuje větu (mluví zmateně?).
2. Volej: v budově lékaře nebo {{kpr}}, jinde {{155}}. Řekni, že máš podezření na mrtvici.
3. Zapamatuj si nebo zjisti, **kdy** příznaky začaly nebo kdy byl naposledy v pořádku.
4. Zůstaň s ním, nedávej mu jíst ani pít.

## Diabetik je zmatený, potí se, třese
@id hypoglykemie
@pilne 2
@klic hypoglykémie, cukrovka, diabetik, nízký cukr, inzulin, potí se, třese se, zmatený
@viz cukrovka-pankreas
> Nízký cukr u diabetika: když je při vědomí a polyká, dej mu cukr. Když není, nic do úst a volej pomoc.

### Hned
1. Zeptej se, jestli je diabetik a jestli nemá u sebe glukózu nebo sladký nápoj.
2. Když je při vědomí a umí polykat: ať vypije sladký nápoj (džus, slazená limonáda) nebo sní hroznový cukr.
3. Zavolej nejbližšího zdravotníka. Když se do 10–15 minut nezlepší, volej {{kpr}} nebo {{155}}.
4. Když ztratí vědomí: zotavovací poloha, nic do úst, volej pomoc.

### Tip
- Po operaci slinivky může cukrovka začít nově: [[cukrovka-pankreas]].

## Těžká alergická reakce
@id alergie-anafylaxe
@pilne 3
@klic alergie, anafylaxe, alergická reakce, otok, otok rtů, vyrážka, kopřivka, adrenalin, epipen
@viz kolaps
> Otok obličeje nebo jazyka, dušnost a slabost po léku, jídle nebo bodnutí hmyzem jsou život ohrožující stav.

### Hned
1. Volej pomoc: v budově nejbližší lékař nebo {{kpr}}, jinde {{155}}.
2. Když má u sebe adrenalinové pero (např. EpiPen), pomoz mu ho použít podle návodu na pouzdru.
3. Když se mu špatně dýchá, ať sedí. Když je slabý a bledý, ať leží se zvednutýma nohama.
4. Když přestane normálně dýchat, začni resuscitovat: [[kolaps]].

## Pád pacienta nebo návštěvy
@id pad
@pilne 2
@klic pád, upadl, spadl, zakopl, zranění, uklouzl, hlava
@viz mdloba, nezadouci-udalost
> Nezvedej ho hned. Nejdřív zjisti, jestli není zraněný, a přivolej zdravotníka.

### Hned
1. Zeptej se, jestli ho něco bolí, jestli se uhodil do hlavy a jestli ví, co se stalo.
2. Ať zůstane ležet nebo sedět, dokud nepřijde zdravotník. Když nereaguje: [[strom-zle-osobne]].
3. Zavolej nejbližší sestru nebo lékaře. Venku v areálu při zranění volej {{155}}.
4. Zabraň dalšímu pádu (mokrá podlaha, kabel) a dej vědět provozu.

### Zapiš
- Pád v nemocnici se hlásí jako nežádoucí událost: [[nezadouci-udalost]]. Zapiš čas, místo a svědky.

## Zmatený nebo dezorientovaný člověk
@id zmateny-clovek
@pilne 2
@klic zmatený, dezorientovaný, delirium, neví kde je, bloudí, nemluví k věci, zmatenost
@viz demence, ztraceny-pacient, hypoglykemie
> Nová zmatenost může být příznak vážného stavu (infekce, cukr, mrtvice, léky). Nehodnoť, předej zdravotníkovi.

### Hned
1. Mluv klidně, krátkými větami, představ se.
2. Zjisti, jestli má u sebe doprovod nebo kartičku diabetika.
3. Zavolej nejbližšího zdravotníka. Když má příznaky mrtvice: [[mrtvice]].
4. Nenech ho odejít samotného, dokud ho nepřevezme zdravotník nebo doprovod.

### Nedělej
- Nepřesvědčuj ho, že „si to plete“. Uklidňuj a buď u něj.

## Rozcestník: Pacient volá, že mu je zle
@id strom-zle-telefon
@typ strom
@pilne 3
@klic telefon, volá, je mu zle, bolest, horečka, krvácení, zvrací, příznaky, po telefonu
> Po telefonu nic nehodnotíš. Rozlišíš jen, jestli je to tísňové (155), urgentní (lékař hned), nebo běžné (lékař v rámci dne).
? start | Mluví souvisle a dýchá bez potíží?
- Ne: dusí se, mluví zmateně, ztrácí vědomí → tisen
- Ano → varovne
? varovne | Má něco z toho? Bolest na hrudi, náhlá dušnost, silné krvácení, horečka 38 °C a víc během léčby, zmatenost, náhlá slabost končetin nebo porucha řeči, silná bolest břicha, opakované zvracení nebo průjem, žloutenka s horečkou či zimnicí, nová silná bolest zad se slabostí nohou.
- Ano, život ohrožující (hrudník, dušnost, krvácení, ochrnutí) → tisen
- Ano, ostatní z výčtu → urgent
- Ne, nebo si není jistý → bezne
! tisen | Tísňová situace – {{155}}
1. Řekni: „Teď hned zavolejte 155. Já mezitím dám vědět lékaři.“
2. Když nemůže volat sám, zjisti přesnou adresu a kdo je s ním, a volej {{155}} ty. Druhým telefonem nebo přes kolegu.
3. Když je to možné, zůstaň s ním na lince, dokud nedorazí pomoc.
4. Pak informuj ošetřujícího lékaře a zapiš kontakt (Výsledek: Eskalováno lékaři).
! urgent | Urgentní – lékař hned
1. Řekni: „Tohle musí hned posoudit lékař. Nikam neodcházejte, do 15 minut se vám ozveme.“
2. Hned volej ošetřujícího lékaře, lékaře ve službě {{lekar_sluzba}} nebo podle instrukcí, které pacient dostal (onkologie, urgentní příjem {{urgent}}).
3. Když se lékaře nedovoláš do 15 minut, řekni pacientovi, ať jede na urgentní příjem nebo volá {{155}}.
4. Ověř, že se lékař pacientovi opravdu ozval. Zapiš kontakt.
5. Podrobnosti: [[telefon-varovne-priznaky]], [[horecka-lecba]], [[po-operaci-potize]].
! bezne | Běžný dotaz – předej lékaři v rámci dne
1. Zapiš si přesně, co pacient popisuje, od kdy a co už zkoušel.
2. Předej to ošetřujícímu lékaři (osobně nebo e-mailem, metodou [[sbar]]).
3. Řekni pacientovi, kdy se mu kdo ozve, a co má udělat, když se to zhorší: „Když se to zhorší nebo přidá horečka či dušnost, volejte 155 nebo jeďte na urgentní příjem.“
4. Dej si upomínku, že ověříš, jestli se lékař ozval.

## Pacient po telefonu popisuje varovné příznaky
@id telefon-varovne-priznaky
@pilne 3
@krok podklady, mdt, plan, lecba
@klic varovné příznaky, telefon, příznaky, hodnotit, triáž, zhoršení, volá pacient
@viz strom-zle-telefon, varovne-priznaky, sbar
> Nehodnoť, jestli je to vážné. Zapiš, co říká, a hned to předej lékaři. Vždy řekni, co dělat, když se to zhorší.

### Hned
1. Poslouchej a zapisuj doslova: co, od kdy, jak silné (0–10), co se změnilo.
2. Zeptej se, jestli je doma sám a jestli může v případě potřeby někdo přijet.
3. Rozhodni podle [[strom-zle-telefon]]: tísňové / urgentní / běžné.
4. Předej lékaři strukturovaně ([[sbar]]) a ověř, že informaci převzal.

### Co říct
- „Děkuju, že voláte. Tohle musí posoudit lékař, hned mu to předám.“
- „Kdyby se to zhoršilo dřív, než se vám ozve, volejte 155.“

### Nedělej
- Neříkej „to bude asi z léků“ ani „to nic není“.
- Nenech pacienta „počkat do příští kontroly“, aniž to schválil lékař.

### Zapiš
- Excel → Kontakty: Kanál Telefon, Důvod Jiné, Výsledek Eskalováno lékaři. Do poznámky jen věcně, bez jmen.

## Horečka během chemoterapie
@id horecka-lecba
@pilne 3
@krok lecba
@klic horečka, teplota, chemoterapie, neutropenie, febrilní neutropenie, zimnice, třesavka, infekce
@viz strom-zle-telefon, imunita-infekce
> Horečka 38 °C a víc během chemoterapie může znamenat život ohrožující infekci při nízké imunitě. Řeší se ještě týž den, i v noci.

### Hned
1. Zeptej se na teplotu, kdy měl poslední chemoterapii a jestli má zimnici, dušnost nebo je zmatený.
2. Zmatenost, dušnost, slabost, bezvědomí: volat {{155}}.
3. Jinak: ať hned volá na kontakt, který dostal od onkologie, nebo jede na urgentní příjem. Řekni, že dostává chemoterapii.
4. Sama hned dej vědět ošetřujícímu onkologovi nebo lékaři ve službě.

### Co říct
- „Horečka během chemoterapie se nesmí odkládat. Prosím, hned volejte onkologii, nebo jeďte na urgentní příjem a řekněte, že máte chemoterapii.“

### Nedělej
- Neodkládej to na zítra a neraď léky na horečku.

## Potíže doma po operaci
@id po-operaci-potize
@pilne 3
@krok plan, lecba
@klic po operaci, rána, hnisá, teče z rány, bolest břicha, horečka po operaci, zvracení, nemůže na stolici, otok, drén
@viz strom-zle-telefon, seroma-dren, stomie-potize
> Horečka, sílící bolest břicha, zvracení, zarudlá či vytékající rána nebo nefunkční stomie po operaci patří hned chirurgovi.

### Hned
1. Zjisti, kdy byl operovaný, co ho trápí, od kdy a jestli má horečku.
2. Silná bolest, zmatenost, dušnost, krvácení: {{155}}.
3. Ostatní: předej hned operatérovi, ambulanci kliniky nebo lékaři ve službě {{lekar_sluzba}}.
4. Domluv, kdy a kde ho lékař uvidí, a ověř, že se mu ozvali.

### Nedělej
- Neraď převazy, léky ani dietu. Patří to sestře nebo lékaři.

## Pacient čekající na MDT se zhoršuje
@id zhorseni-ceka-na-mdt
@pilne 2
@krok podklady, mdt
@klic zhoršení, hubne, slábne, čeká na MDT, čekání, horší se, bolesti, žloutenka
@viz strom-zle-telefon, urgentni-vic, spatny-stav
> Zhoršení během čekání může změnit plán i spěch. Lékař o něm musí vědět hned, ne až na onkoboardu.

### Hned
1. Akutní potíže řeš podle [[strom-zle-telefon]].
2. Neakutní zhoršení (hubnutí, slabost, bolesti) předej ošetřujícímu lékaři ještě dnes.
3. Zeptej se lékaře, jestli se má urychlit vyšetření nebo MDT, a podle toho uprav termíny.

### Zapiš
- Do poznámky u pacienta: datum a co se změnilo. Do Kontaktů: Výsledek Eskalováno lékaři.

## Jak volat 155
@id volat-155
@typ navod
@pilne 2
@klic 155, 112, záchranka, tísňové volání, dispečer, co říct, sanitka
@viz kolaps, neslysici-nevidomy
> Dispečer vede rozhovor. Ty odpovídáš a nezavěšuj první.

### Co říct
1. **Kde jsi**: přesná adresa, budova, patro, vchod. V areálu FN Motol: V Úvalu 84, Praha 5, a číslo pavilonu nebo vchodu.
2. **Co se stalo** jednou větou: „Muž asi 60 let, nereaguje a nedýchá.“
3. **Kolik lidí** a v jakém stavu.
4. **Tvoje číslo** a nezavěšuj, dokud to dispečer neřekne.

### Tip
- Telefon dej na hlasitý odposlech, ať můžeš dělat, co dispečer říká.
- 112 funguje i bez kreditu a SIM. Tísňovou SMS lze poslat na 112, 150, 155 i 158. Aplikace Záchranka pošle polohu.
- Pošli někoho naproti sanitce ke vchodu.

## První pomoc v kostce
@id prvni-pomoc-zaklad
@typ navod
@pilne 1
@klic první pomoc, základy, zotavovací poloha, bezpečí, co dělat
@viz kolaps, volat-155, aed
> Bezpečí, posouzení, pomoc, péče do příjezdu. Nemusíš být dokonalá, stačí jednat.

### Postup
1. **Bezpečí**: neohroz sebe (provoz, elektřina, oheň, agresivní člověk).
2. **Reaguje?** Oslov a zatřes rameny.
3. **Dýchá normálně?** Zakloň hlavu, dívej se, poslouchej, cíť dech nejvýš 10 sekund.
4. **Volej pomoc**: v budově {{kpr}}, jinde {{155}}.
5. Nedýchá normálně: resuscitace [[kolaps]]. Dýchá: zotavovací poloha a sleduj ho.
6. Zůstaň u něj, dokud nepřevezme zdravotník.

### Tip
- Kurz první pomoci jednou za rok či dva ti vrátí jistotu. Zeptej se nadřízené, jestli ho nemocnice nabízí.

## AED – automatický defibrilátor
@id aed
@typ navod
@pilne 1
@klic AED, defibrilátor, srdce, elektrody, výboj
@viz kolaps
> AED mluví a sám rozhodne, jestli dát výboj. Nemůžeš nic pokazit, když děláš, co říká.

### Postup
1. Zapni přístroj (víko nebo tlačítko) a poslouchej pokyny.
2. Odhal hrudník a nalep elektrody podle obrázku (pravá podklíčková oblast, levý bok).
3. Při analýze a výboji se nikdo nesmí pacienta dotýkat.
4. Hned po výboji nebo když výboj není doporučen, pokračuj ve stlačování hrudníku.

### Tip
- Zjisti si, kde je nejbližší AED u tvé kanceláře a v pavilonu. Mapa AED je i v aplikaci Záchranka.
