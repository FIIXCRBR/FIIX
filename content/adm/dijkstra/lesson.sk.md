Na skúške: **Dijkstrov algoritmus**.

## Najkratšia cesta

**Ohodnotený graf:** každá hrana má váhu w ≥ 0 (dĺžka, čas, cena). Dĺžka cesty = súčet váh jej hrán. **Úloha:** nájsť najkratšiu cestu zo štartu s do ostatných vrcholov (napríklad z x do y).

**Dijkstrov algoritmus**

1. Štart dostane ohodnotenie W(s) = 0, ostatné vrcholy ∞.
2. Spomedzi **nefixovaných** vrcholov vyberte ten s najmenším W, nazvime ho u, a **zafixujte** ho: jeho vzdialenosť je už definitívna.
3. Pre každého nefixovaného suseda v vrchola u: ak W(u) + w(u,v) < W(v), prepíšte W(v) a zapíšte predchodcu u.
4. Opakujte kroky 2–3, kým nie sú fixované všetky vrcholy (alebo cieľ).
5. Cestu prečítate **odzadu** cez predchodcov.

V orientovanom grafe ideme len po smere šípky: susedia u sú vrcholy, do ktorých z u vedie šípka.

> Dijkstra funguje iba pre **nezáporné** váhy: predpokladá, že fixovaná vzdialenosť sa už nezmenší.

::: quiz
Dijkstrov algoritmus nemusí dať správny výsledok, ak graf má
- [x] záporné váhy
- [ ] cykly
- [ ] násobné hrany
- [ ] viac ako 10 vrcholov
> Fixovaná vzdialenosť by sa cez zápornú hranu ešte mohla zmenšiť.
:::

## Ako to napísať na písomke

Písomka chce „všetky fázy riadne popíšte pomocou **hodnotiacich funkcií**“.

1. **Tabuľka:** prvý stĺpec štart, potom ostatné vrcholy abecedne. 1. riadok: štart 0, ostatné ∞. V každom ďalšom riadku prepíšte ohodnotenia nefixovaných vrcholov (predchodca hore malým písmenom, W dole).
2. V každom riadku **zvýraznite** vrchol s najmenším W (fixuje sa); jeho stĺpec ďalej nevypĺňate. Pri 12 vrcholoch má tabuľka **12 riadkov**.
3. **Hodnotiace funkcie:** po fixovaní u napíšte pre každého nefixovaného suseda v riadok W(v) = W(u) + w(u,v) = … < W(v) → **ZM** (zmena), inak „bez zmeny“ (napr. 8 ≮ 5).
4. Cestu prečítajte odzadu cez predchodcov a napíšte jej dĺžku.

::: tip
Pri rovnakom najmenšom W fixujte vrchol, ktorý je skôr v abecede. Výsledná vzdialenosť bude rovnaká, ale tabuľka bude zhodná s riešením.
:::

## Príklad krok po kroku (x → y)

Klikajte ▶. Fixované vrcholy sú oranžové, modré hrany vedú k predchodcom, v rámčeku sú hodnotiace funkcie aktuálneho kroku a pod nimi tabuľka.

<div class="tgw">
<div class="player" data-dij="DG x y"></div>
</div>

> **Častá chyba:** po zafixovaní e (8) sa zabudne aktualizovať jeho susedov d a m. Správne je d = 12 (cez e, nie 14 cez c), m = 9 (nie 15) a y = 12 cez m (nie 17 cez p). Najkratšia cesta: x–h–g–f–e–m–y = 2 + 1 + 2 + 3 + 1 + 3 = 12. Ak na obrázku hrana e–m nie je, výsledok je iný: overte si to.

## Vzorová písomka, úloha 4: z h do a

<div class="tgw">
<div class="player" data-dij="XG h a"></div>
</div>

Výsledok: **h–g–e–a = 3 + 4 + 4 = 11**.

::: solution Hodnotiace funkcie: všetky fázy
- z h: W(c) = 0 + 8 = 8 < ∞ ZM; W(d) = 0 + 9 = 9 < ∞ ZM; W(g) = 0 + 3 = 3 < ∞ ZM; W(y) = 0 + 2 = 2 < ∞ ZM → fix y
- z y: W(e) = 2 + 10 = 12 < ∞ ZM; W(f) = 2 + 11 = 13 < ∞ ZM; W(g) = 2 + 5 = 7 ≥ 3 → fix g
- z g: W(d) = 3 + 2 = 5 < 9 ZM; W(e) = 3 + 4 = 7 < 12 ZM → fix d
- z d: W(b) = 5 + 6 = 11 < ∞ ZM; W(c) = 5 + 7 = 12 ≥ 8; W(e) = 5 + 5 = 10 ≥ 7; W(x) = 5 + 10 = 15 < ∞ ZM → fix e
- z e: W(a) = 7 + 4 = 11 < ∞ ZM; W(b) = 7 + 9 = 16 ≥ 11; W(f) = 7 + 2 = 9 < 13 ZM → fix c
- z c: W(x) = 8 + 6 = 14 < 15 ZM → fix f
- z f: W(a) = 9 + 3 = 12 ≥ 11 → fix a (cieľ)
- (dokončenie tabuľky) z a: W(b) = 11 + 7 = 18 ≥ 11; W(x) = 11 + 2 = 13 < 14 ZM → fix b
- z b: W(x) = 11 + 4 = 15 ≥ 13 → fix x

Cesta odzadu: a arrow e arrow g arrow h, teda h–g–e–a = 11.
:::

## Ten istý graf z x do y

<div class="tgw">
<div class="player" data-dij="XG x y"></div>
</div>

x–a–e–g–y = 2 + 4 + 4 + 5 = **15**, zhoduje sa s poznámkami.

## Orientovaný graf, 12 vrcholov (12 riadkov)

<div class="tgw">
<div class="player" data-dij="DRG x y"></div>
</div>

> Cesta x–f–j–i–d–y = 5 + 2 + 5 + 4 + 5 = **21**. Pozor, e nezostáva ∞: šípka d → e (4) dáva e = 20 (cez d). Na výsledok x → y to nemá vplyv.

## Trenažér: vyplňte tabuľku

::: trainer dijkstra
