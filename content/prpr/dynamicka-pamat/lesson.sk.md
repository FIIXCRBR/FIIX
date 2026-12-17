Piata téma: kde a kedy vzniká pamäť pre premenné, ako si ju vyžiadať za behu programu a ako súvisia polia s
ukazovateľmi.

## 1. Statická a dynamická alokácia

Alokácia je vyhradenie pamäťového priestoru.

- **Statická alokácia** – prekladač vopred pozná pamäťové nároky (napr. dve premenné `double` a jedna
  `char`) a miesto sa vyhradí pri spustení programu. Takto žijú globálne premenné, od spustenia po koniec
  programu.
- **Na zásobníku** – lokálne premenné funkcie vznikajú pri vstupe do funkcie a zanikajú pri výstupe; to
  zabezpečuje prekladač. Je to rýchle a pamäť sa uvoľní sama.
- **Dynamická alokácia** – pamäť na **halde** si program vyžiada za behu, keď vopred nevie, koľko jej bude
  treba (napr. obsah súboru). Existuje od alokovania po explicitné uvoľnenie a riadi ju programátor.

## 2. Funkcie na prácu s pamäťou

Všetky sú v `stdlib.h` (okrem `memset` zo `string.h`).

- `void *malloc(size_t n)` – vyhradí súvislý blok `n` bajtov. Pamäť **nie je** inicializovaná. Pri
  neúspechu vráti `NULL`.
- `void *calloc(size_t n, size_t velkost)` – vyhradí `n * velkost` bajtov a vynuluje ich.
- `void *realloc(void *p, size_t velkost)` – zmení veľkosť bloku; pôvodný obsah zostane zachovaný (pri
  zmenšení sa blok skráti), pridaná pamäť nie je inicializovaná. Pre `p == NULL` funguje ako `malloc`.
- `void free(void *p)` – uvoľní blok, ktorý vrátil `malloc`, `calloc` alebo `realloc` (nie hocijaký
  ukazovateľ, napr. posunutý ukazovateľovou aritmetikou).
- `void *memset(void *p, int hodnota, size_t n)` – nastaví `n` bajtov na hodnotu, rýchlejšie ako cyklus.

Postup: vypočítať počet bajtov (`pocet * sizeof(typ)`), uložiť adresu do ukazovateľa daného typu,
skontrolovať `NULL`, používať, uvoľniť a nastaviť ukazovateľ na `NULL`:

```c
int n = 5;
int *pole = (int *) malloc(n * sizeof(int));
if (pole == NULL) {
    printf("Nepodarilo sa pridelit pamat\n");
    return 1;
}
for (int i = 0; i < n; i++)
    pole[i] = i * 10;
free(pole);
pole = NULL;
```

- `free` pamäť nevymaže. Citlivé údaje (heslá) pred uvoľnením prepíšte.
- Po `free` môže tú istú pamäť dostať niekto iný, hoci starý ukazovateľ na ňu stále ukazuje
  (use-after-free). Preto ukazovateľ nastavte na `NULL`; `free(NULL)` je v poriadku.
- Operátor `sizeof` zistí veľkosť typu alebo objektu v bajtoch a vyhodnotí sa pri preklade.

### Neuvoľnená pamäť (memory leak)

C nemá garbage collector. Blok na halde zostáva vyhradený, kým ho niekto neuvoľní – aj keď funkcia, ktorá
ho alokovala, dávno skončila a ukazovateľ na neho zanikol. Na hľadanie takých chýb slúži napr.
`valgrind --leak-check=full ./program`.

### Alokácia vo funkcii

Ak má funkcia alokovať pole pre volajúceho, nestačí jej odovzdať ukazovateľ hodnotou – priradila by len
svojej kópii a adresa by sa stratila. Treba odovzdať **adresu ukazovateľa** (ukazovateľ na ukazovateľ) alebo
adresu vrátiť:

```c
void alokuj(int **p_pole, int n)
{
    *p_pole = (int *) malloc(n * sizeof(int));
}

int *pole = NULL;
alokuj(&pole, 10);
free(pole);
```

::: quiz
Čo vráti `malloc`, ak sa pamäť nepodarí prideliť?
- [ ] 0 bajtov pamäte s náhodným obsahom
- [x] NULL
- [ ] program sa hneď ukončí
:::

## 3. Ukazovateľová aritmetika

S ukazovateľmi možno robiť len niektoré operácie: pripočítať a odčítať celé číslo, porovnať dva
ukazovatele rovnakého typu a odčítať dva ukazovatele rovnakého typu. Zmysel to má len v rámci jedného bloku
pamäte (poľa).

Aritmetika pracuje po **prvkoch**, nie po bajtoch: `p + 1` posunie adresu o `sizeof(*p)` bajtov.

```c
char c, *p_c = &c;     /* nech &c == 10 */
int i, *p_i = &i;      /* nech &i == 20, sizeof(int) == 4 */
double f, *p_f = &f;   /* nech &f == 30, sizeof(double) == 8 */
/* potom p_c + 1 == 11, p_i + 1 == 24, p_f + 1 == 38 */
```

Rozdiel dvoch ukazovateľov do toho istého poľa je počet prvkov medzi nimi. Porovnanie (`<`, `==`, …) má
zmysel, keď sú rovnakého typu a ukazujú do toho istého úseku pamäte; s `NULL` sa dá porovnať vždy.

::: task c5-aritmetika

## 4. Polia a ukazovatele

Zápis `pole[X]` je definovaný ako `*(pole + X)`. Pre `int A[10]` a `int *p` preto platí `A[0] == *A`,
`A[3] == *(A + 3)` a rovnako `p[3] == *(p + 3)`.

- Meno statického poľa je **konštantný** ukazovateľ na jeho začiatok: `p = A;` je správne, `A = p;` je
  chyba (statické pole sa nedá presunúť).
- `sizeof(A)` je veľkosť celého statického poľa (napr. 40), `sizeof(p)` je len veľkosť ukazovateľa (napr. 8).
  Veľkosť dynamického poľa si preto treba pamätať v premennej.

### Pole ako parameter funkcie

`int maximum(int pole[], int n)` je to isté ako `int maximum(int *pole, int n)`: do funkcie sa odovzdá
adresa začiatku poľa. Funkcia preto pracuje s **originálom**, zmeny prvkov zostanú, a vo funkcii sa už
nedá zistiť veľkosť poľa – musí prísť ako ďalší argument. Dá sa odovzdať aj časť poľa:
`maximum(x + 2, 5)` hľadá maximum v prvkoch `x[2]` až `x[6]`.

Typické chyby: zápis za koniec poľa (`pole[N]`), priradenie do celého poľa (`pole = 1`), chyba v
ukazovateľovej aritmetike.

::: quiz
Platí `int x[10], *p = x + 3;`. Ktorý výraz je ten istý prvok ako `p[2]`?
- [ ] `x[2]`
- [x] `x[5]`
- [ ] `*(x + 2)`
> `p[2] == *(p + 2) == *(x + 3 + 2)`.
:::
