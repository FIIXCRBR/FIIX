Na skúške: **párovanie pri nerovnakom počte** účastníkov na oboch stranách.

## Párovanie

**Párovanie** (matching) v grafe G = (V, E) je množina hrán M ⊆ E, v ktorej **žiadne dve hrany nemajú spoločný vrchol**. Takéto hrany voláme **nezávislé**.

Použitie: zoznamka, sprostredkovanie služieb, prideľovanie úloh zamestnancom (každý vie robiť len niektoré úlohy, nikto nerobí dve naraz), výber spolubývajúcich, rozvrh predmetov.

## Bipartitné grafy

Graf je **bipartitný**, ak sa jeho vrcholy dajú rozdeliť do dvoch disjunktných množín X a Y tak, že každá hrana má jeden koniec v X a druhý v Y. Píšeme G = (X ∪ Y, E).

- **Kritérium:** graf je bipartitný práve vtedy, keď **nemá kružnicu nepárnej dĺžky** (napr. trojuholník). Mriežka je bipartitná: vrcholy zafarbíme šachovnicovo.
- **Kompletný bipartitný graf** K_(m,n): |X| = m, |Y| = n a každý vrchol z X je spojený s každým z Y; má m · n hrán.

Príklad: zamestnanci X = {D, J, K, L, T} a úlohy Y (sušienky, etikety, cukríky, sirup), hrana = zamestnanec vie úlohu robiť.

::: quiz
Je trojuholník K₃ bipartitný?
- [ ] áno
- [x] nie
> Trojuholník je kružnica dĺžky 3 (nepárna). Dva jeho vrcholy by vždy padli do tej istej množiny a hrana medzi nimi by porušila definíciu.
:::

## Druhy párovaní

Nech M je párovanie v G = (X ∪ Y, E). Vrchol je **saturovaný**, ak je koncom niektorej hrany z M, inak je **nesaturovaný**.

1. M je **maximálne** (maximal), ak sa nedá rozšíriť pridaním ďalšej hrany.
2. M je **maximum** (najväčšie), ak má najviac hrán zo všetkých párovaní. Každé maximum je maximálne, opačne to neplatí.
3. M je **perfektné**, ak je saturovaný **každý** vrchol (potrebuje |X| = |Y|). Perfektné párovanie je automaticky maximum.
4. M je **X-matching**, ak je saturovaný každý vrchol z X (Y-matching analogicky).

## Algoritmus augmentujúcej cesty

Hľadá **najväčšie** párovanie v bipartitnom grafe.

1. Nájdite ľubovoľné začiatočné párovanie M.
2. U = nesaturované vrcholy z X. Ak U = ∅, M je X-matching, koniec.
3. Vyberte x ∈ U a pozrite jeho susedov N(x).
4. Ak je niektorý sused y nesaturovaný, pridajte hranu xy do M.
5. Inak hľadajte **striedavú cestu** z x: hrana mimo M, hrana v M, hrana mimo M, … Ak končí v nesaturovanom vrchole, je to **augmentujúca cesta**: hrany na nej vymeníme (z M von, ostatné do M) a párovanie sa zväčší o 1.
6. Ak z x žiadna augmentujúca cesta nevedie, x ostane nesaturovaný. Pokračujte ďalším vrcholom z U.

Príklad (modrá = M, červená = augmentujúca cesta, oranžové = nesaturované vrcholy z X):

<div class="tgw">
<div class="player" data-aug="1"></div>
</div>

**Hallova veta (1935, Philip Hall; „marriage theorem“).** Bipartitný graf G = (X ∪ Y, E) má X-matching práve vtedy, keď pre **každú** podmnožinu S ⊆ X platí

|S| ≤ |N(S)|,

kde N(S) je množina všetkých susedov vrcholov z S. Ak nájdete jedinú S s |N(S)| < |S|, X-matching neexistuje.

::: quiz
V grafe sú dva vrcholy a, c ∈ X, ktorých jediný sused je h. Existuje X-matching?
- [ ] áno, ak je |X| ≤ |Y|
- [x] nie
> S = {a, c} má N(S) = h, teda |N(S)| = 1 < 2 = |S|. Hallova podmienka neplatí.
:::

## Trenažér: maximálne párovanie

::: trainer parovanie

## Stabilné párovanie

Každý účastník má **poradie preferencií**. Perfektné párovanie je **stabilné**, ak neexistuje dvojica, ktorá by **obaja** radšej boli spolu ako so svojimi súčasnými partnermi. Takú dvojicu voláme blokujúca.

**Gale–Shapleyho algoritmus** (vstup: preferencie, n mužov a n žien):

1. Každý muž dá ponuku žene, ktorá je u neho na najvyššom mieste a ešte ho neodmietla.
2. Ak má každá žena jednu ponuku, priradenie je stabilné, koniec.
3. Žena s viacerými ponukami (vrátane toho, koho už drží) si ponechá najlepšiu podľa svojho poradia a ostatných odmietne.
4. Odmietnutí muži dajú ponuku ďalšej žene vo svojom zozname; opakujte kroky 2–4.

Výsledok je vždy stabilný. Je najlepší pre stranu, ktorá dáva ponuky: keď ponuky dávajú ženy, dostane každá svoju prvú voľbu.

Príklad, ponuky dávajú muži (R = Rob, S = Stan, T = Ted, W = Will; a = Anne, b = Brenda, c = Carol, d = Diana):

<div class="tgw">
<div data-gs="men"></div>
</div>

Ponuky dávajú ženy:

<div class="tgw">
<div data-gs="women"></div>
</div>

## Nerovnaký počet a neakceptovateľní partneri

V tejto podobe sa algoritmus rieši na skúške. Pojmy: bipartitný graf, párovanie (matching), stabilné párovanie, (ne)akceptovateľný partner, preferencia.

- **Vstup:** tabuľka preferencií a údaj, kto volí (napr. muži).
- **Výstup:** stabilné párovanie a jeho cena.

1. Každý muž osloví svoju prvú voľbu.
2. Ak má každá žena jedno oslovenie, párovanie je stabilné.
3. Inak každá oslovená žena:
   - odmietne neakceptovateľných (tých, ktorých nemá v zozname),
   - **accept:** ak oslovil jej najlepší ešte dostupný muž, prijme ho natrvalo a ostatných odmietne,
   - **maybe:** inak si ponechá najlepšieho z tých, čo ju oslovili, rozhodnutie odloží a ostatných odmietne (**reject**).
4. Každý odmietnutý muž osloví najvyššie preferovanú ženu, ktorá ho ešte neodmietla.
5. Opakujte kroky 2–4, kým párovanie nie je stabilné alebo kým nezadaný muž nemá koho osloviť.

**Nerovnaký počet.** Ak skupiny nemajú rovnako veľa členov, menšiu doplníme o **ducha** G: nikoho neakceptuje a nikto neakceptuje jeho (jeho zoznam je ∅). Kto skončí bez partnera, je **single**.

Prijatý pár (accept) sa už nemení: muža aj ženu prečiarknite v zoznamoch ostatných. Pri každom behu (kole) si nakreslite oslovenia šípkami a ku každej žene napíšte accept, maybe alebo reject.

**Cena párovania** je súčet poradí: pre každý pár sčítame, na koľkom mieste je žena v zozname muža a muž v zozname ženy. Menšia cena je lepšia.

Príklad (volia muži, 5 mužov a 4 ženy, preto pridáme ducha G):

| muž | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| A | P | R | S | T |
| B | R | P | S | T |
| C | T | P | S | R |
| D | T | S | R | P |
| E | R | S | T | P |

| žena | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| P | B | A | C | D | E |
| R | C | B | E | D | A |
| S | A | B | C | D | E |
| T | E | C | D | A | B |
| G | ∅ | | | | |

1. beh: P: A maybe; R: B > E, E reject, B maybe; T: C > D, D reject, C maybe.
2. beh: P: A maybe; R: B maybe; S: D > E, E reject, D maybe; T: C maybe.
3. beh: E osloví T. Pre T je E prvá voľba: T: E > C, C reject, **E accept** (cena 3 + 1).

Ďalej sa postupuje rovnako. Po 8 behoch: A–P, B–R, C–S, E–T, D je single. Cena 4 + 3 + 3 + 6 = 16, 2 muži a 1 žena dostali svoju prvú voľbu.

Keď volia ženy, stačí 1 beh: P–B, R–C, S–A, T–E, cena 3 + 5 + 4 + 4 = 16. Všetky 4 ženy majú prvú voľbu, žiadny muž. Výhodu má vždy strana, ktorá volí.

V trenažéri vyplníte každý beh sami: komu kto dáva ponuku a čo žena odpovie. Celý príklad je ako vzor 1, príklad s neakceptovateľnými partnermi (volia ženy) ako vzor 2.

::: trainer gale-shapley

> Ďalšia téma: [toky v sieťach](/adm/toky/) (Ford–Fulkerson).
