Na skúške: **DFS a BFS**.

## Prehľadávanie do hĺbky a do šírky

Strom (alebo graf) môžeme systematicky prejsť dvoma spôsobmi. Na písomke je to úloha 7.

**Prehľadávanie do hĺbky – DFS (depth-first).** Ideme čo najhlbšie: z vrchola hneď do prvého nenavštíveného suseda. Keď nemáme kam ísť, **vrátime sa** o krok späť. Pomôcka: **zásobník** (stack, LIFO – posledný dnu, prvý von).

**Prehľadávanie do šírky – BFS (breadth-first).** Ideme po vrstvách: najprv všetci susedia štartu, potom ich susedia atď. Pomôcka: **front** (queue, FIFO – prvý dnu, prvý von).

Poradie susedov: v strome zľava doprava, v grafe abecedne (ak zadanie nehovorí inak). Každý vrchol zapíšeme iba raz.

::: quiz
Ktorá dátová štruktúra patrí k prehľadávaniu do šírky?
- [ ] zásobník (LIFO)
- [x] front (FIFO)
- [ ] halda
> BFS spracúva vrcholy v poradí, v akom ich objavil: prvý objavený je prvý spracovaný.
:::

## Vzorová písomka, úloha 7

Strom s koreňom 3, deti sú nakreslené zľava doprava:

<div class="tgw">
<figure><div id="treeFig" style="width:760px;max-width:100%"></div></figure>
</div>

::: solution Riešenie
**DFS:** 3, 1, 0, 2, 5, 8, 13, 19, 14, 15, 18, 16, 4, 6, 12, 17, 20, 7, 9, 11, 21, 10

**BFS:** 3, 1, 4, 0, 14, 16, 6, 7, 10, 2, 8, 15, 18, 12, 17, 20, 9, 5, 13, 19, 11, 21
:::

<div class="tgw">
<div id="treeTxt"></div>
</div>

## Trenažér: DFS a BFS

::: trainer prehladavanie
