Štvrtá téma: ako vyzerá pamäť programu, čo je ukazovateľ a ako s ním pracovať a ako sú v C uložené reťazce.

## 1. Pamäť a adresy

Pamäť je veľa buniek s pevnou veľkosťou, zvyčajne 1 bajt. Premenná zaberá jednu alebo viac buniek (napr.
`int` 4 bajty) a jej **adresa** je adresa prvej z nich. Adresy sa zapisujú šestnástkovo (`0x…`).

Pamäť vyhradená programu má časti:

- **inštrukcie** – kód programu,
- **statické dáta** – globálne premenné,
- **zásobník** (stack) – volania funkcií a lokálne premenné,
- **halda** (heap) – dynamicky alokovaná pamäť (`malloc`, `free`, ďalšia téma).

## 2. Ukazovateľ

Ukazovateľ je premenná, v ktorej je uložená **adresa**. Všetky ukazovatele sú rovnako veľké, ale typ
ukazovateľa musí zodpovedať typu premennej, na ktorú ukazuje – podľa neho sa vie, koľko bajtov od adresy
čítať a ako ich interpretovať.

```c
int i = -10;
int *p_i = &i;     /* & = adresa premennej; p_i ukazuje na i */
*p_i = 25;         /* * = obsah na adrese; teraz i == 25 */
printf("%p\n", (void *) p_i);   /* adresa sa vypisuje formátom %p */
```

- `&` (referenčný operátor) vráti adresu svojho argumentu. Konštanta ani výraz adresu nemajú: `&15` a
  `&(i + 3)` sú chyby.
- `*` (dereferenčný operátor) pracuje s obsahom miesta, kam ukazovateľ ukazuje. `*p = 10` mení premennú,
  `p = 10` by zmenilo samotnú adresu (chyba).
- Pozor: `int *a, b;` – ukazovateľ je len `a`, `b` je obyčajný `int`.
- Neinicializovaný ukazovateľ ukazuje na náhodné miesto. Pred použitím ho treba nastaviť.
- **NULL** je ukazovateľ, ktorý nikam neukazuje (`#define NULL 0` alebo `((void *) 0)` v `stdio.h`); dá sa
  priradiť ukazovateľu ľubovoľného typu a testovať `if (p == NULL)`.
- Prístup na adresu, ktorá programu nepatrí, končí chybou **Segmentation fault**.

Dva ukazovatele: `p_1 = p_2;` nastaví `p_1` na rovnaké miesto ako `p_2`, kým `*p_1 = *p_2;` skopíruje
hodnotu z miesta `p_2` na miesto `p_1`. Ak na jedno miesto ukazuje viac ukazovateľov, každý ho môže
zmeniť – pozor na vzájomné prepisovanie.

**Ukazovateľ na ukazovateľ:** `int a, *p_a = &a, **p_p = &p_a;` – platí `a == *p_a == **p_p` a
`&a == p_a == *p_p`.

**Generický ukazovateľ** `void *` môže ukazovať na ľubovoľný typ, pred použitím ho však treba pretypovať:

```c
int i; float f;
void *p = &i;
*(int *) p = 2;        /* i = 2 */
p = &f;
*(float *) p = 3.5;    /* f = 3.5 */
```

Konverzii ukazovateľov rôznych typov sa vyhýbajte; ak sa nedá, pretypujte explicitne: `p_c = (char *) p_i;`.

::: task c4-ukazovatele

## 3. Odovzdanie parametra ukazovateľom

Argumenty sa odovzdávajú hodnotou, takže funkcia nemôže zmeniť premennú volajúceho. Volanie odkazom C nemá
(má ho C++), rieši sa **ukazovateľom**: odovzdáme adresu a funkcia mení obsah na nej.

```c
void vymen(int *p_a, int *p_b)
{
    int pom = *p_a;
    *p_a = *p_b;
    *p_b = pom;
}

/* volanie */
int a = 5, b = 13;
vymen(&a, &b);          /* teraz a == 13, b == 5 */
```

Častá chyba je `vymen(a, b)`: funkcia by považovala hodnoty 5 a 13 za adresy. Rovnako cez ukazovatele
funkcia „vráti“ viac výsledkov naraz, napr. `void kruh(int r, float *obvod, float *obsah)`.

::: quiz
Ktoré volanie správne odovzdá funkcii `void nastav(int *x)` premennú `int n`?
- [ ] `nastav(n);`
- [x] `nastav(&n);`
- [ ] `nastav(*n);`
:::

## 4. Ukazovateľ na funkciu

Aj kód funkcie má adresu. Ukazovateľ na funkciu sa využíva napr. na callback – registráciu funkcie, ktorá
sa zavolá pri udalosti. Dôležitá je **signatúra** (typy argumentov a návratový typ), nie meno:

```c
int scitaj(int a, int b) { return a + b; }
int vynasob(int a, int b) { return a * b; }

int (*p_f)(int, int) = &scitaj;   /* & nie je povinný */
printf("%d\n", p_f(1, 3));        /* 4; (*p_f)(1, 3) funguje tiež */
p_f = vynasob;
printf("%d\n", p_f(7, 2));        /* 14 */
```

Čítanie definícií: `double *z();` je funkcia vracajúca ukazovateľ na `double`, `int (*v)();` je
ukazovateľ na funkciu vracajúcu `int`.

## 5. Reťazce

Reťazec je jednorozmerné pole `char` ukončené znakom `'\0'` (ASCII 0, nepliesť s číslicou `'0'`, ktorá má
kód 48). Dĺžka reťazca je pozícia znaku `'\0'`.

```c
char s[10] = "ahoj";                    /* pole 10 znakov, použitých 5 vrátane '\0' */
char t[] = "abrakadabra";               /* veľkosť podľa textu */
char u[] = {'A', 'h', 'o', 'j', '\0'};  /* to isté ako "Ahoj" */
char *k = "Jan";                        /* ukazovateľ na reťazcovú konštantu */
```

- Reťazcovú konštantu nemožno meniť (`k[1] = 'o'` je chyba).
- Statickému poľu nemožno priradiť reťazec: `s = "nazdar";` sa nepreloží.
- `'x'` je jeden znak (1 bajt), `"x"` je reťazec z dvoch bajtov (`'x'` a `'\0'`).
- `NULL` (ukazovateľ nikam) a prázdny reťazec (`'\0'` na pozícii 0) sú rôzne veci.

S reťazcom sa pracuje ako s poľom, nezabudnite ho ukončiť:

```c
for (i = 0; i < 9; i++)
    s[i] = '*';
s[9] = '\0';
```

Vstup a výstup reťazcov: `scanf("%s", s)` (bez `&`, meno poľa je adresa; číta po bielu medzeru),
`printf("%s", s)`, `puts(s)` (vypíše a odriadkuje), `fgets(s, max, stdin)` (načíta celý riadok, najviac
`max - 1` znakov, **vrátane** `'\n'`). `gets` je nebezpečná, lebo nepozná veľkosť poľa. `sprintf` a
`sscanf` pracujú ako `printf` a `scanf`, ale zapisujú do reťazca a čítajú z reťazca.

### Knižnica string.h

Reťazec sa nedá kopírovať priradením ani porovnať operátormi `==`, `<`. Na to sú funkcie:

| funkcia | čo robí |
|---|---|
| `strlen(s)` | dĺžka bez `'\0'` |
| `strcpy(kam, co)` | skopíruje `co` do `kam` (`kam` musí byť dosť veľké) |
| `strcat(kam, co)` | pripojí `co` na koniec `kam` (miesto: `strlen(kam) + strlen(co) + 1`) |
| `strcmp(s1, s2)` | 0 ak sú rovnaké, záporné ak `s1` je skôr, inak kladné (podľa kódov znakov, `'Z'` je pred `'a'`) |
| `strchr(s, c)` | ukazovateľ na prvý výskyt znaku, inak `NULL` |
| `strstr(s1, s2)` | ukazovateľ na prvý výskyt `s2` v `s1`, inak `NULL` |
| `strncpy`, `strncat`, `strncmp` | to isté pre najviac `n` znakov |
| `strrchr(s, c)` | posledný výskyt znaku |

Prevod reťazca na číslo (`stdlib.h`): `atoi`, `atol`, `atof`.

### Knižnica ctype.h

Testy znakov: `isalpha`, `isdigit`, `isalnum`, `islower`, `isupper`, `isspace`, `ispunct`, `isxdigit`,
`isprint`, `iscntrl`. Prevod: `tolower`, `toupper`.

Typické chyby: malé cieľové pole pri `strcpy`, chýbajúci `'\0'`, porovnávanie cez `==` namiesto `strcmp`,
pokus spojiť reťazce operátorom `+`.

::: quiz
Akú hodnotu vráti `strlen("Ahoj\n")`?
- [ ] 4
- [x] 5
- [ ] 6
> Počítajú sa všetky znaky pred `'\0'`, teda aj `'\n'`.
:::
