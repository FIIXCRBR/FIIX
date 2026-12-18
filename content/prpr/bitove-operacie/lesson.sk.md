Deviata téma: práca s jednotlivými bitmi čísla, argumenty z príkazového riadku a čo všetko robí
preprocesor ešte pred prekladom.

## 1. Dvojková sústava

Číslo sa do dvojkovej sústavy prevedie opakovaným delením dvomi; zvyšky prečítané **zdola nahor** dávajú
dvojkový zápis. Napr. 4: `4 / 2 = 2` zvyšok 0, `2 / 2 = 1` zvyšok 0, `1 / 2 = 0` zvyšok 1, teda `100`.

## 2. Bitové operátory

| operátor | význam | bit výsledku je 1, keď… |
|---|---|---|
| `x & y` | bitový súčin (AND) | oba bity sú 1 |
| `x \| y` | bitový súčet (OR) | aspoň jeden bit je 1 |
| `x ^ y` | exkluzívny súčet (XOR) | bity sú rôzne |
| `~x` | jednotkový doplnok | bit bol 0 |
| `x << n` | posun doľava o `n` | sprava sa dopĺňajú nuly |
| `x >> n` | posun doprava o `n` | bity sprava sa strácajú |

Argumenty nesmú byť `float`, `double` ani `long double`.

```
  0011      0011      0011
& 0101    | 0101    ^ 0101    ~ 0101
= 0001    = 0111    = 0110    = 1010
```

Pozor na rozdiel medzi logickými a bitovými operátormi: pre `unsigned i = 1, j = 2` má `i && j` hodnotu 1
(obe čísla sú nenulové, teda pravdivé), ale `i & j` hodnotu 0 (`01 & 10 = 00`).

Typické použitia:

- `x & 1` – je číslo nepárne? (testuje najnižší bit)
- `c & 0x7F` – nechá len 7 najnižších bitov, ostatné vynuluje (**maska**);
- `x | 1` – nastaví najnižší bit na 1 (párne číslo zväčší o 1, nepárne nechá);
- `x ^ y` – nenulové práve vtedy, keď sa čísla líšia;
- `x << 1` je rýchle násobenie dvomi, `x << 3` násobenie ôsmimi, `x >> 1` celočíselné delenie dvomi;
  napr. `j * 80 == (j << 6) + (j << 4)`. Posun je stratový: bity, ktoré vypadnú za hranicu typu, sa stratia;
- `(x >> i) & 1` – hodnota `i`-teho bitu;
- `x &= ~0xF` – vynuluje posledné 4 bity nezávisle od veľkosti `int` (na rozdiel od `x &= 0xFFF0`).

Operátory `<<` a `>>` majú veľmi nízku prioritu, výrazy s nimi zátvorkujte.

### Príznaky (flags)

Jednotlivé bity jedného čísla môžu niesť nezávislé informácie áno/nie:

```c
#define CITAT    0x1      /* bit 0 */
#define ZAPISAT  0x2      /* bit 1 */
#define SPUSTIT  0x4      /* bit 2 */

unsigned int prava = 0;
prava |= CITAT | ZAPISAT;          /* nastaví dva bity */
prava &= ~ZAPISAT;                 /* vynuluje bit */
if (prava & SPUSTIT) { … }         /* test bitu */
if (!(prava & (ZAPISAT | SPUSTIT))) { … }   /* ani jeden z dvoch bitov */
```

::: quiz
Aká je hodnota `0x0C | 0x03` (desiatkovo)?
- [ ] 0
- [ ] 12
- [x] 15
> `1100 | 0011 = 1111`.
:::

## 3. Bitové pole

Bitové pole je štruktúra, v ktorej má každá položka určený počet bitov (najmenej 1); celé sa zmestí do
veľkosti `int`. Šetrí pamäť (viac malých čísel v jednom) a umožňuje pristupovať k jednotlivým bitom.
Položky môžu byť `signed` alebo `unsigned`, preto to vždy uveďte.

```c
typedef struct {
    unsigned den    : 5;     /* 0–31 */
    unsigned mesiac : 4;     /* 0–15 */
    unsigned rok    : 7;     /* 0–127, napr. rok - 1980 */
} DATUM;
```

Spolu s `union` sa ten istý obsah dá čítať raz po položkách a raz ako jedno celé číslo.

## 4. Parametre funkcie main

Program dostáva údaje nielen zo vstupu a súborov, ale aj z príkazového riadku:

```c
int main(int argc, char *argv[])      /* alebo char **argv */
```

- `argc` je počet argumentov, `argv` pole reťazcov s nimi; `argv[0]` je meno (cesta) programu.
- Argumenty sa oddeľujú medzerou; argument s medzerou sa dáva do úvodzoviek. Volanie
  `test "ahoj svet" x` dá `argc == 3`, `argv[1]` je `ahoj svet`.
- Tretí parameter `char *envp[]` obsahuje premenné prostredia, posledný prvok je `NULL`; jednu premennú
  vráti aj `getenv()` zo `stdlib.h`. Premenné prostredia nemeňte.
- Návratová hodnota `main` je správa pre operačný systém (0 = bez chyby).

## 5. Preprocesor

Preprocesor spracuje zdrojový text **pred** prekladačom: odstráni komentáre, vloží hlavičkové súbory,
nahradí makrá a vykoná podmienený preklad. Syntax nekontroluje. Riadky preň začínajú znakom `#`.

### Symbolické konštanty

```c
#define MAX 1000
#define PI 3.14
#define DVE_PI (2 * PI)
#define SUBOR "data.txt"
```

- Za hodnotou nie je `;` a medzi menom a hodnotou nie je `=`.
- Mená sa píšu veľkými písmenami; konštanta platí od definície do konca súboru.
- V reťazci v úvodzovkách sa makro nerozvinie: `printf("MAX")` vypíše `MAX`.
- Dlhú hodnotu možno rozdeliť na viac riadkov znakom `\` na konci riadku.
- Zmena hodnoty: najprv `#undef MAX`, potom nové `#define MAX 20`.

### Makrá s parametrami

Krátky výpočet, ktorý sa pri preprocesingu priamo vloží do kódu – rýchlejší program, ale dlhší kód
(funkcia: kratší, ale pomalší program).

```c
#define je_velke(c) ((c) >= 'A' && (c) <= 'Z')
#define na_druhu(x) ((x) * (x))
```

Zátvorka s parametrami musí nasledovať hneď za menom (bez medzery). Telo aj každý parameter dávajte do
zátvoriek: s `#define zle(x) x * x` sa `zle(a + b)` rozvinie na `a + b * a + b`. Makrami sú napr. aj
`getchar()` a `putchar(c)` a funkcie z `ctype.h`.

### #include a podmienený preklad

`#include <subor.h>` hľadá v systémových priečinkoch, `#include "subor.h"` v aktuálnom priečinku.

```c
#if 0
    časť programu, ktorá sa neprekladá (lepšie ako vnorené komentáre)
#endif

#ifdef LADENIE
    printf("x = %d\n", x);     /* ladiaci výpis, len ak je LADENIE definované */
#endif
```

Ďalej `#ifndef`, `#elif`, `#else`, `#if defined MENO` (dá sa kombinovať viac podmienok) a `#error text`
(chybová správa počas preprocesingu, preklad sa nespustí).

::: quiz
Na čo sa rozvinie `na_druhu(n + 1)`, ak `#define na_druhu(x) x * x`?
- [ ] `(n + 1) * (n + 1)`
- [x] `n + 1 * n + 1`
- [ ] `n * n + 1`
> Makro je čisto textová náhrada, preto parametre v tele treba zátvorkovať.
:::
