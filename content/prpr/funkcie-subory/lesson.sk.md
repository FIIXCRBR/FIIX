Tretia téma: ako rozdeliť program na funkcie, ako C pracuje so vstupom a výstupom a ako sa číta a zapisuje
do súborov. Na konci je typová konverzia.

## 1. Funkcie

Program v C sa skladá z funkcií. Vykonávanie začína volaním `main()` a končí jej opustením. Funkcia je
pomenovaná skupina príkazov, ktorá spracuje svoje argumenty a vráti výsledok:

```c
návratový_typ meno(argumenty)
{
    telo;
    return hodnota;
}
```

```c
int vacsie(int a, int b)              /* definícia */
{
    return (a > b) ? a : b;
}

int main(void)
{
    int m = vacsie(3, 8);             /* volanie, m = 8 */
    printf("%d\n", m);
    return 0;
}
```

- Funkcia, ktorá nič nevracia, má typ `void` (funguje ako procedúra); funkcia bez argumentov má v zátvorke
  `void`: `int f(void);`.
- Argumenty sú lokálne premenné funkcie a odovzdávajú sa **hodnotou**: funkcia dostane kópiu, zmena vnútri
  sa navonok neprejaví.
- Výsledok sa dostane von návratovou hodnotou, cez ukazovatele (ďalšia téma) alebo globálnou premennou
  (neodporúča sa).
- Funkcie sa nedajú vnárať: v tele funkcie nemôže byť definícia inej funkcie, len jej volanie.

`return` ukončí funkciu (snažte sa mať jeden `return` na konci), `exit(EXIT_SUCCESS)` alebo
`exit(EXIT_FAILURE)` zo `stdlib.h` ukončí celý program. `assert(podmienka)` z `assert.h` zastaví program s
chybou, ak podmienka neplatí (`#define NDEBUG` ho vypne).

### Deklarácia (prototyp) a definícia

Prototyp povie prekladaču meno funkcie, počet a typy argumentov a návratový typ; pamäť sa pri ňom
nevyhradzuje. Definícia obsahuje telo a musí prototypu zodpovedať (mená argumentov môžu byť iné).

```c
int sucet(int, int);          /* neúplná deklarácia */
int sucet(int a, int b);      /* úplná deklarácia */
```

Funkcia musí byť pred miestom volania známa: buď ju definujeme skôr (napr. pred `main`), alebo pred
volaním uvedieme aspoň jej prototyp.

::: note
Poradie vyhodnocovania argumentov pri volaní nie je štandardom určené. `f(i++, i += 2)` môže dať rôzne
výsledky na rôznych prekladačoch. Do argumentov dávajte len výrazy, ktoré hodnoty čítajú.
:::

### Bloky a rozsah platnosti

Zložené zátvorky `{ }` tvoria blok. Premenná definovaná v bloku existuje len v ňom a na jeho konci zaniká
(**lokálna**). **Globálna** premenná je definovaná mimo funkcií a nezaniká medzi volaniami funkcií.

::: quiz
Funkcia `void zdvojnasob(int x) { x = 2 * x; }` sa zavolá ako `int a = 5; zdvojnasob(a);`. Aká je potom
hodnota `a`?
- [x] 5
- [ ] 10
> Argument sa odovzdáva hodnotou: funkcia zmenila len svoju kópiu.
:::

## 2. Štandardný vstup a výstup

Program nevie, odkiaľ dáta prichádzajú a kam idú. Zvyčajne je vstup klávesnica a výstup obrazovka, ale pri
spustení sa dajú presmerovať do súborov:

```
./program < vstup.txt > vystup.txt
```

Dáta sa ukladajú do vyrovnávacej pamäte (buffer): na obrazovku sa text posiela po riadkoch, na disk po
blokoch. Vyprázdnenie bufferu sa dá vynútiť cez `fflush(stdout)`.

V `stdio.h` sú tri prúdy: `stdin` (vstup), `stdout` (výstup) a `stderr` (chybové hlásenia). Dajú sa
použiť všade, kde sa čaká súbor: `getc(stdin)` je to isté ako `getchar()`, `putc(c, stdout)` ako
`putchar(c)`.

Koniec vstupu oznamuje konštanta `EOF`. Typické čítanie po znakoch:

```c
int c;
while ((c = getchar()) != EOF) {
    /* spracuj znak c */
}
```

Podobne `scanf` vracia počet úspešne načítaných hodnôt, takže `while (scanf("%d", &x) == 1)` číta čísla,
kým nejaké sú.

## 3. Súbory

Súbor je postupnosť bajtov na disku. **Textový** súbor obsahuje znaky (čísla sú uložené ako číslice),
**binárny** obsahuje bajty tak, ako sú v pamäti.

So súborom pracujeme cez ukazovateľ `FILE *`:

```c
FILE *fr, *fw;
if ((fr = fopen("vstup.txt", "r")) == NULL) {
    printf("Subor sa nepodarilo otvorit.\n");
    return 1;
}
fw = fopen("vystup.txt", "w");
/* … čítanie z fr, zápis do fw … */
fclose(fr);
fclose(fw);
```

Režimy `fopen`: `"r"` čítanie, `"w"` nový súbor na zápis (existujúci sa **vymaže**), `"a"` zápis na koniec,
`"r+"`, `"w+"`, `"a+"` čítanie aj zápis; pre binárny súbor sa pridá `b` (`"rb"`, `"wb"`). Ak sa súbor
otvoriť nepodarí, `fopen` vráti `NULL`. V ceste vo Windows treba spätné lomítko zdvojiť: `"C:\\data.txt"`.

| klávesnica / obrazovka | súbor |
|---|---|
| `c = getchar();` | `c = getc(f);` |
| `putchar(c);` | `putc(c, f);` |
| `scanf("…", …);` | `fscanf(f, "…", …);` |
| `printf("…", …);` | `fprintf(f, "…", …);` |
| – | `fgets(s, n, f);` (riadok), `fputs(s, f);` |

Binárne súbory: `fread` a `fwrite` čítajú a zapisujú celé bloky. Pozícia v súbore: `ftell(f)` ju zistí,
`fseek(f, posun, odkiaľ)` ju nastaví (`SEEK_SET` začiatok, `SEEK_CUR` aktuálna pozícia, `SEEK_END` koniec),
`rewind(f)` skočí na začiatok. `ungetc(c, f)` vráti prečítaný znak späť do bufferu. Ďalej `remove`,
`rename` a `tmpfile`.

Súbor zatvárajte hneď, keď ho už nepotrebujete: počet otvorených súborov je obmedzený a pri páde programu
by sa dáta z bufferu stratili. `fclose` vráti `EOF`, ak zatvorenie zlyhá.

::: quiz
Čo sa stane, ak existujúci súbor `data.txt` otvoríme cez `fopen("data.txt", "w")`?
- [ ] zápis pokračuje na konci súboru
- [x] obsah sa vymaže a súbor má veľkosť 0
- [ ] fopen vráti NULL
:::

## 4. Typová konverzia

Každá hodnota je v pamäti postupnosť bitov a typ určuje, ako sa majú čítať. C kontroluje typy pri preklade.
Konverzia je **implicitná** (automatická) alebo **explicitná** (pretypovanie).

Implicitne: `char` a `short` sa vo výrazoch menia na `int`. Ak majú dva operandy rôzny typ, ten „nižší“ sa
prevedie na „vyšší“ podľa poradia `int` → `unsigned int` → `long` → `unsigned long` → `float` → `double` →
`long double`. Pri priradení sa pravá strana prevedie na typ ľavej strany:

```c
double x = 5;      /* x = 5.0 */
int i = 7.9;       /* i = 7, desatinná časť sa odreže */
```

Pretypovanie: `(typ) výraz`, napr. `(double) sucet / pocet` dá reálne delenie, `(int) 3.99` dá 3,
`(char) 65` dá znak `'A'`.
