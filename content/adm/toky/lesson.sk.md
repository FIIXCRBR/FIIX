Na skúške: **toky v sieti** (Fordov–Fulkersonov algoritmus). Každú iteráciu treba zapísať: cestu p, c(p) = min{…} a nový objem toku |f|.

## Sieť a tok

**Sieť** je orientovaný graf (digraf), v ktorom má každá hrana **kapacitu** c(e) (ohodnotenie). Jeden vrchol je **zdroj** s (source), druhý **výpust** t (sink).

**Tok** f priraďuje každej hrane číslo f(e) tak, aby platilo:

- do zdroja nič nepriteká a z výpuste nič neodteká: f⁻(s) = f⁺(t) = 0,
- sieť nepreťažujeme: 0 ≤ f(e) ≤ c(e) pre každú hranu e,
- žiadny vrchol okrem s a t tok nezadržiava ani nevyrába: f⁺(v) = f⁻(v) pre v ≠ s, t,
- **objem toku** je |f| = f⁺(s) = f⁻(t): čo vytečie zo zdroja, dotečie až do výpuste.

Tu f⁺(v) je súčet toku na hranách, ktoré z v vychádzajú, a f⁻(v) súčet na hranách, ktoré do v vchádzajú. Na obrázku sa pri hrane píše f(e)/c(e), napr. 20/26. Rozdiel c(e) − f(e) je **voľná kapacita** hrany.

::: quiz
Hrana má zápis 17/20. Koľko toku po nej ešte môžeme poslať v smere šípky?
- [ ] 17
- [x] 3
- [ ] 20
> Voľná kapacita je c(e) − f(e) = 20 − 17 = 3.
:::

## Horný odhad

Viac, ako sa zmestí do hrán zo zdroja, zo zdroja nevytečie. Viac, ako sa zmestí do hrán do výpuste, do výpuste nedotečie. Preto

0 ≤ |f| ≤ min{súčet kapacít hrán zo s, súčet kapacít hrán do t}.

Tento odhad si napíšte na začiatku. Keď ho tok dosiahne, máte maximum a ďalej netreba hľadať.

## Fordov–Fulkersonov algoritmus (Edmonds–Karp)

- **Úloha:** maximalizovať tok v sieti.
- **Vstup:** sieť G(V, E, c) s kapacitami c, zdroj s a výpust t.
- **Výstup:** maximálny tok f v sieti a jeho objem |f|.
- **Myšlienka:** postupne zvyšujeme priepustnosť pozdĺž ciest p: s → … → t.

1. Inicializácia: pre každú hranu f(u, v) := 0.
2. Kým v G existuje cesta p zo s do t s voľnou kapacitou na každej hrane:
   - c(p) := min{voľná kapacita hrán na p},
   - hrana p v smere s → t: f(u, v) := f(u, v) + c(p),
   - hrana p proti smeru s → t: f(u, v) := f(u, v) − c(p).
3. Verifikácia: pre každý vrchol overte podmienky toku.

**Spätná hrana.** Cesta môže prejsť hranou aj proti šípke, napr. a → b ← c. Vtedy tok na hrane c → b **znížime**. Proti šípke unesie hrana najviac toľko, koľko po nej práve tečie, teda f(c, b). Tak sa tok „presmeruje“ a uvoľní miesto inde.

::: tip
Pri každej hrane cesty si napíšte, koľko ešte unesie: v smere šípky c(e) − f(e), proti šípke f(e). Najmenšie z týchto čísel je c(p). Najčastejšia chyba je vziať pri spätnej hrane kapacitu c(e) namiesto toku f(e).
:::

::: quiz
Cesta ide po hrane d → b proti šípke a hrana má zápis 2/7. Koľko unesie?
- [x] 2
- [ ] 5
- [ ] 7
> Proti šípke môžeme tok iba znížiť, a to najviac na 0. Po hrane tečie 2, preto unesie 2.
:::

## Príklad 1: |f| = 78

Sieť má vrcholy s, a, b, c, d, e, t a hrany (kapacity): s→a 26, s→b 37, s→c 17, a→b 10, a→d 20, c→b 20, b→d 35, b→e 15, c→e 15, d→e 10, d→t 48, e→t 30.

Horný odhad: zo s vychádza 26 + 37 + 17 = 80, do t vchádza 48 + 30 = 78, teda 0 ≤ |f| ≤ min{80, 78} = 78.

| iterácia | cesta p | c(p) | |f| |
|---|---|---|---|
| 1 | s → a → d → e → t | min{26, 20, 10, 30} = 10 | 10 |
| 2 | s → c → b → d → t | min{17, 20, 35, 48} = 17 | 27 |
| 3 | s → b → e → t | 15 | 42 |
| 4 | s → b → d → t | 18 | 60 |
| 5 | s → a → d → t | 10 | 70 |
| 6 | s → a → b ← c → e → t | 5 | 75 |
| 7 | s → b ← c → e ← d → t | 3 | 78 |

V 6. iterácii ide cesta proti hrane c → b (tok na nej klesne zo 17 na 12), v 7. iterácii proti c → b a d → e.

Výsledný tok: s→a 25/26, s→b 36/37, s→c 17/17, a→b 5/10, a→d 20/20, c→b 9/20, b→d 35/35, b→e 15/15, c→e 8/15, d→e 7/10, d→t 48/48, e→t 30/30.

**Verifikácia** pre každý vrchol, napr. b: priteká 36 + 5 + 9 = 50, odteká 35 + 15 = 50. Objem |f| = 78 sa rovná hornému odhadu, takže máme maximum.

## Príklad 2: tok menší ako odhad

Hrany: s→a 8, s→d 3, a→b 9, d→b 7, d→c 4, b→t 2, c→t 5. Odhad: 0 ≤ |f| ≤ min{11, 7} = 7.

1. p: s → d → b → t, c(p) = min{3, 7, 2} = 2, |f| = 2.
2. p: s → d → c → t, c(p) = 1, |f| = 3.
3. p: s → a → b ← d → c → t. Proti hrane d → b tečie 2, preto c(p) = min{8, 9, 2, 3, 4} = 2 a |f| = 5.

Ďalšia cesta už neexistuje: hrana s → d je plná (3/3) a b → t tiež (2/2). Tieto dve hrany tvoria **rez**: keď ich odstránime, zo s do t sa nedostaneme. Ich kapacita je 3 + 2 = 5 = |f|, preto je tok maximálny, hoci je menší ako odhad 7.

::: note
V materiáli je pri tomto príklade pri 3. ceste c(p) = min{8, 9, 3, 4} = 3, ale výsledný objem |f| = 5 aj výsledný tok zodpovedajú správnemu c(p) = 2.
:::

## Trenažér

V trenažéri zapisujete cesty sami (napr. `s a d t`), počítate c(p) a |f|, nakoniec maximálny tok a rez. Program kontroluje každú cestu na toku, ktorý vznikol z vašich predchádzajúcich ciest. Vzor 1 a vzor 2 sú príklady vyššie.

::: trainer toky

::: task odhad-a-maximum
