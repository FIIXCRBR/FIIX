Siedma téma: ako si v C vytvoriť vlastný dátový typ – nové meno pre typ (`typedef`), záznam z viacerých
položiek (`struct`), vymenovaný typ (`enum`) a prekrývajúce sa položky (`union`).

## 1. typedef

`typedef` zavedie nové meno pre typ a skráti zápis zložitých typov:

```c
typedef float *P_FLOAT;          /* P_FLOAT je ukazovateľ na float */
typedef int *P_INT;
typedef P_INT *P_P_INT;          /* ukazovateľ na ukazovateľ na int */
typedef double (*P_FD)();        /* ukazovateľ na funkciu vracajúcu double */

P_INT pole = (P_INT) malloc(10 * sizeof(int));
P_FD funkcie[10];                /* pole 10 ukazovateľov na funkcie */
```

## 2. Štruktúra

Štruktúra je **heterogénny** typ: skladá sa z položiek rôznych typov, s ktorými sa dá pracovať ako s jedným
objektom (pole je homogénne – všetky prvky majú rovnaký typ). Hodí sa na bod so súradnicami, zamestnanca,
študenta… Veľkosť štruktúry je súčet veľkostí položiek plus prípadné zarovnanie.

Štruktúra sa dá definovať viacerými spôsobmi; odporúčaný je pomenovať štruktúru aj typ (líšia sa len
veľkosťou písmen):

```c
typedef struct miery {
    int vyska;
    float vaha;
} MIERY;

MIERY pavol, jan;            /* netreba písať struct */
struct miery karol;          /* aj toto funguje */
```

Bez `typedef` treba pri každej premennej písať `struct miery`; anonymná `struct { … } a, b;` sa nedá použiť
inde v programe.

K položkám sa pristupuje **bodkou**: `pavol.vyska = 182;`. Často sa používa pole štruktúr:
`MIERY ludia[100]; ludia[5].vaha = 62.5;`.

### Kopírovanie

Štruktúry sa dajú kopírovať priradením `b = a;` – skopírujú sa všetky položky. Dokonca aj pole, ktoré je
položkou štruktúry, sa takto skopíruje celé (samotné polia sa priradiť nedajú).

Ak je však položkou **ukazovateľ**, skopíruje sa len adresa, nie dáta, na ktoré ukazuje. Obe štruktúry
potom zdieľajú tú istú pamäť a prepisujú si ju; keď jednu uvoľníme, druhá ukazuje na neplatné miesto. To je
**plytká kópia**. **Hlboká kópia** vyžaduje vlastný blok pamäte: `malloc` a skopírovanie obsahu (napr.
`memcpy`).

### Ukazovateľ na štruktúru a operátor ->

```c
typedef struct {
    char meno[30];
    int rocnik;
} STUDENT;

STUDENT s, *p_s;
p_s = (STUDENT *) malloc(sizeof(STUDENT));   /* alebo p_s = &s; */
(*p_s).rocnik = 3;     /* zátvorky sú nutné, bodka má vyššiu prioritu ako * */
p_s->rocnik = 3;       /* to isté, prehľadnejšie */
```

Zápis `*p_s.rocnik` je chyba: znamená `*(p_s.rocnik)`.

### Štruktúra vo funkcii

- **Hodnotou** (`void zapis(STUDENT st, int r)`): funkcia dostane kópiu, zmena sa nepropaguje a kopírovanie
  veľkej štruktúry na zásobník je pomalé a zaberá pamäť. Vhodné pre malé štruktúry.
- **Ukazovateľom** (`void zapis(STUDENT *st, int r) { st->rocnik = r; }`): funkcia mení originál, kopíruje
  sa len adresa.
- Funkcia môže štruktúru aj **vrátiť** (`KOMP scitaj(KOMP a, KOMP b)`) alebo vrátiť ukazovateľ na štruktúru
  alokovanú na halde.

::: task c7-pristup

## 3. Vymenovaný typ enum

`enum` je typ s obmedzeným zoznamom pomenovaných celočíselných konštánt; zvyšuje čitateľnosť programu.

```c
typedef enum {
    MODRA, CERVENA, ZELENA, ZLTA        /* 0, 1, 2, 3 */
} FARBY;

FARBY c = CERVENA;
```

Ak hodnoty nepriradíme, sú `0, 1, 2, …`. Dajú sa priradiť explicitne; ak len niektorým, ďalšia hodnota je
vždy o 1 väčšia ako predchodca – takú zmes radšej nepoužívajte. `printf("%s", c)` je chyba; vypíše sa
`printf("%d", (int) c)`, cez `switch`, alebo (ak hodnoty idú od 0) cez pole názvov:

```c
const char *nazvy[] = { "Modra", "Cervena", "Zelena", "Zlta" };
printf("Farba: %s\n", nazvy[c]);
```

## 4. Union

`union` vyzerá ako štruktúra, ale všetky položky sú v **tej istej** pamäti; vyhradí sa miesto pre najväčšiu
z nich. V danej chvíli má zmysel len jedna položka – zápis do jednej prepíše ostatné. Union si nepamätá,
ktorá položka bola zapísaná naposledy, preto sa často dáva do štruktúry spolu s `enum`, ktorý to
zaznamenáva:

```c
typedef enum { ZNAK, CELE, REALNE } TYP;
typedef union { char c; int i; float f; } ZIF;
typedef struct {
    TYP typ;           /* čo je práve uložené */
    ZIF hodnota;
} POLOZKA;
```

Union sa využíva na opätovné využitie pamäte pri veľkých poliach a na reinterpretáciu tých istých bitov.

::: quiz
Platí `typedef union { char c; int i; double d; } U;` a `sizeof(double) == 8`, `sizeof(int) == 4`. Koľko
bajtov zaberie premenná typu `U` (bez ohľadu na zarovnanie)?
- [ ] 13
- [x] 8
- [ ] 4
> Union má veľkosť najväčšej položky.
:::
