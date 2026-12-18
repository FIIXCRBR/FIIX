Desiata téma: ako rozdeliť väčší program do viacerých súborov a ako C určuje, kde premenná žije a kto ju
vidí.

## 1. Hlavičkový a zdrojový súbor

Kód, ktorý sa dá použiť aj inde (overenie vstupu, matematické funkcie…), nechceme kopírovať. Príbuzné
funkcie preto vyčleníme do samostatnej knižnice z dvoch súborov:

- **hlavičkový súbor** `.h` – **rozhranie**: deklarácie (prototypy) funkcií, symbolické konštanty, typy;
- **zdrojový súbor** `.c` – **implementácia** funkcií deklarovaných v hlavičke.

```c
/* kniznica.h */
#ifndef KNIZNICA_H
#define KNIZNICA_H
int inkrement(int a);
#endif

/* kniznica.c */
#include "kniznica.h"
int inkrement(int a) { return a + 1; }

/* main.c */
#include "kniznica.h"
int main(void) { return inkrement(6) - 7; }
```

- `#include <subor.h>` hľadá v systémových priečinkoch, `#include "subor.h"` v aktuálnom priečinku,
  `#include "/cesta/subor.h"` na danej ceste. Hlavička sa pri preprocesingu vloží namiesto riadku `#include`.
- Konštrukcia `#ifndef … #define … #endif` chráni pred **viacnásobným vložením** tej istej hlavičky.
- Vkladá sa **len hlavičkový** súbor, nikdy `.c` – tak sa oddelí rozhranie od implementácie.
- Do prekladu treba zahrnúť všetky `.c` súbory: `gcc -o program main.c kniznica.c`.

## 2. Vkladanie súborov vs oddelený preklad

- **Vkladanie** (`#include "s1.c"` …) vytvorí jeden veľký súbor a jeden objektový súbor. Pri každej zmene
  sa musí prekladať všetko a globálne identifikátory jednotlivých častí sa nedajú skryť.
- **Oddelený preklad**: každý `.c` sa preloží zvlášť na objektový súbor a linker ich spojí. Pri zmene sa
  prekladá len zmenený súbor a na častiach môže súčasne pracovať viac programátorov.

## 3. Globálne a lokálne premenné

- **Globálna** premenná je definovaná mimo funkcií a platí od miesta definície po koniec súboru. Je
  automaticky inicializovaná na 0 (lepšie sa na to nespoliehať).
- **Lokálna** premenná je definovaná vo funkcii alebo bloku a platí po koniec bloku. Automaticky
  inicializovaná **nie je**.
- Lokálna premenná **prekryje** globálnu s rovnakým menom.

## 4. Pamäťové triedy

Určujú, kde v pamäti premenná leží a kde je viditeľná.

| trieda | použitie |
|---|---|
| `auto` | implicitná pre lokálne premenné; leží na zásobníku, existuje od vstupu do funkcie po jej koniec, nie je inicializovaná (`auto int i;` je to isté ako `int i;`) |
| `extern` | implicitná pre globálne premenné; leží v dátovej oblasti; pri oddelenom preklade **deklaruje** premennú definovanú v inom súbore |
| `static` | lokálna premenná si zachová hodnotu medzi volaniami (existuje od prvého volania do konca programu); globálna premenná alebo funkcia je viditeľná len vo svojom súbore |
| `register` | lokálna premenná by mala byť v registri procesora (ak sa dá, vyberá prekladač); nedá sa získať jej adresa |

### extern

Zdieľaná premenná je **definovaná** v jednom súbore bez `extern` a v ostatných **deklarovaná** s `extern`:

```c
/* s1.c */            /* s2.c */
int suma;             extern int suma;
```

V deklarácii `extern` sa premenná nesmie inicializovať. Ak je `int y;` definované v oboch súboroch, linker
nahlási kolíziu; ak je `extern int z;` v oboch, premenná fyzicky neexistuje.

### static

```c
void f(void)
{
    int x = 2;               /* vznikne pri každom volaní znova */
    static int i = 0;        /* inicializuje sa raz, hodnotu si pamätá */
    printf("i: %d, x: %d\n", i, x);
    i++;
    x++;
}
/* tri volania vypíšu i: 0, 1, 2 a x stále 2 */
```

Globálne premenné a funkcie označené `static` sú pri oddelenom preklade dostupné len vo vlastnom súbore –
programátori sa nemusia báť kolízie mien. Ak ich je viac, píšte každú na samostatný riadok.

::: quiz
Čo vypíše tretie volanie `f()` z príkladu vyššie?
- [ ] `i: 0, x: 2`
- [x] `i: 2, x: 2`
- [ ] `i: 2, x: 4`
:::

## 5. Typové modifikátory const a volatile

Celý zápis premennej: `[pamäťová_trieda] [modifikátor] [unsigned] typ meno;`, napr.
`static const unsigned int j = 5;`.

- `const` – hodnota sa po inicializácii nemení. Na rozdiel od `#define` má typ, takže ho prekladač môže
  kontrolovať. Najčastejšie pri parametroch funkcie: `int hladaj(const char *str, char co)` – `str` je len
  vstup. Pozor: `const int max = 100; int pole[max];` je chyba, veľkosť statického poľa určuje `#define`.
- `volatile` – upozorní prekladač, že premennú môže zmeniť nejaká asynchrónna udalosť (napr. hardvérové
  prerušenie); prekladač ju potom „neoptimalizuje“ tak, že by ju nahradil jej starou hodnotou.

::: task c10-triedy

## 6. Ako zostaviť modul

1. Definície funkcií a premenných dajte do `modul.c` a striktne rozlíšte, čo sa použije aj mimo súboru
   (čo najmenej).
2. Všetky ostatné globálne premenné a funkcie označte `static`.
3. Prototypy zdieľaných funkcií a deklarácie zdieľaných premenných (s `extern`), zdieľané konštanty a typy
   dajte do `modul.h`.
4. `modul.c` aj každý súbor, ktorý modul používa, začína systémovými `#include <…>` a potom vlastnými
   `#include "modul.h"`.
5. Komunikácia medzi modulmi má ísť cez funkcie, nie cez globálne premenné.
