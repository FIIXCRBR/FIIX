Druhá téma: ďalšie spôsoby vetvenia, operátory `++` a `--`, tri druhy cyklov a statické jednorozmerné pole.

## 1. Ternárny operátor

`podmienka ? vyraz_1 : vyraz_2` má hodnotu `vyraz_1`, ak podmienka platí, inak `vyraz_2`. Hodí sa na krátke
rozhodnutia vo výraze:

```c
int vacsie = (x > y) ? x : y;          /* maximum z x a y */
printf("%s\n", (n % 2 == 0) ? "parne" : "neparne");
```

## 2. Príkaz switch

Dlhý reťazec `if … else if …`, ktorý porovnáva jednu hodnotu s konštantami, sa dá prepísať cez `switch`:

```c
switch (znak) {
    case 'a':
    case 'A': printf("prve pismeno\n"); break;
    case 'z': printf("posledne pismeno\n"); break;
    default:  printf("ine\n"); break;
}
```

- Výraz musí byť typu `int` alebo typu, ktorý sa naň dá previesť (`char`, `short`, `long`).
- Vetvu ukončuje `break`. Ak `break` chýba, program **pokračuje** ďalšou vetvou až po najbližší `break`
  alebo koniec `switch`; tak sa dá jedna akcia priradiť viacerým hodnotám (`'a'` aj `'A'` vyššie).
- Vetva `default` sa vykoná, keď nesedí žiadna iná; zvykne byť posledná.
- `break` ukončí najvnútornejší cyklus alebo `switch` – pozor na cyklus vnútri `switch` a naopak.

## 3. Inkrement a dekrement

`++` zvýši premennú o 1, `--` ju zníži o 1. Rozdiel je v hodnote výrazu:

- **prefix** `++i`: najprv sa zvýši, výraz má **novú** hodnotu;
- **postfix** `i++`: výraz má **pôvodnú** hodnotu, zvýši sa až potom.

```c
int i = 3, j;
j = ++i;      /* i = 4, j = 4 */
j = i++;      /* j = 4, i = 5 */
j = --i * 2;  /* i = 4, j = 8 */
```

Na konštantu alebo výraz sa použiť nedajú: `7++` ani `--(a + b)` nie sú povolené.

::: quiz
Aké sú hodnoty po `int a = 2, b; b = a++ + 10;`?
- [ ] a = 2, b = 13
- [x] a = 3, b = 12
- [ ] a = 3, b = 13
> Postfix: do súčtu ide pôvodná hodnota 2, až potom sa `a` zvýši na 3.
:::

## 4. Cykly

**for** – keď vopred vieme, koľkokrát (alebo do akej hranice) sa má opakovať:

```c
for (i = 0; i < 10; i++)      /* inicializácia; podmienka; zmena */
    printf("%d ", i);
```

Inicializácia sa vykoná raz, podmienka sa testuje pred každým prechodom, zmena na konci každého prechodu.
Ktorúkoľvek časť možno vynechať, bodkočiarky však zostávajú.

**while** – podmienka sa testuje **pred** prechodom, cyklus teda nemusí prebehnúť ani raz:

```c
while (n > 0) {
    sucet += n % 10;
    n /= 10;
}
```

**do-while** – podmienka sa testuje **po** prechode, telo sa vykoná **aspoň raz** (napr. opakované
načítanie, kým vstup nie je správny):

```c
do {
    scanf("%d", &n);
} while (n < 0);
```

Všetky tri cykly sú zameniteľné: `for` sa dá prepísať na `while` tak, že inicializáciu dáme pred cyklus
a zmenu na koniec tela.

- `break` ukončí cyklus a pokračuje sa za ním;
- `continue` ukončí aktuálny prechod a pokračuje sa ďalším;
- `goto` sa neodporúča, v štruktúrovanom programe sa mu dá vždy vyhnúť.

Odporúčania: jedna riadiaca premenná, meniť ju len v riadiacej časti cyklu, `while` a `for` uprednostniť
pred `do-while`, `break` len tam, kde je naozaj potrebný.

**Operátor čiarka** zreťazí výrazy, vyhodnotia sa zľava a hodnota je hodnota posledného. Mimo hlavičky
cyklu (`for (i = 0, j = n; i < j; i++, j--)`) ho nepoužívajte, zhoršuje čitateľnosť.

::: quiz
Koľkokrát sa vypíše `*`? `int i = 5; do { printf("*"); i++; } while (i < 5);`
- [ ] 0
- [x] 1
- [ ] 5
> do-while vykoná telo aspoň raz, potom podmienka `6 < 5` neplatí.
:::

## 5. Statické jednorozmerné pole

Pole je blok prvkov **rovnakého** typu. Pri statickom poli musí byť počet prvkov známy pri preklade,
preto sa často definuje konštantou:

```c
#define N 10
int x[N];                  /* prvky x[0] … x[9] */

for (i = 0; i < N; i++)
    x[i] = i * i;
```

- Indexy idú od `0` po `N - 1`.
- Prvky **nie sú** automaticky vynulované.
- Hranice sa **nekontrolujú**: `x[10] = 22;` sa preloží, ale zapíše na cudzie miesto v pamäti.

Inicializácia pri definícii: `int a[3] = {1, 2, 3};`, `double c[5] = {5.1, 6.9};` (zvyšok sú nuly),
`double d[5] = {0};` (všetko nuly). Neskôr sa takto priradiť nedá: `b = {1, 2, 3};` je chyba, prvky treba
priradiť po jednom.

Polia sa nedajú porovnať `==` (porovnali by sa adresy, nie obsah) ani skopírovať `=` (to sa nepreloží).
Oboje treba urobiť v cykle prvok po prvku:

```c
int rovnake = 1;
for (i = 0; i < N; i++) {
    b[i] = a[i];                     /* kópia */
}
for (i = 0; i < N; i++) {
    if (a[i] != b[i]) rovnake = 0;   /* porovnanie */
}
```
