Šiesta téma: dvojrozmerné polia (statické aj dynamické), rekurzia a kľúčové slovo `const`.

## 1. Statické dvojrozmerné pole

```c
int xa[2][3];          /* 2 riadky, 3 stĺpce */
xa[1][2] = 7;
```

Pole sa alokuje pri preklade ako **súvislý blok** 6 prvkov uložených **po riadkoch**:
`xa[0][0] xa[0][1] xa[0][2] xa[1][0] xa[1][1] xa[1][2]`.

- `xa[i]` je ukazovateľ na `i`-ty riadok, `xa` ukazovateľ na celé pole; `xa` a `xa[0]` majú rovnakú adresu,
  ale iný typ, preto `xa + 1` a `xa[0] + 1` sú rôzne adresy.
- `xa[i][j] == *(xa[i] + j) == *(*(xa + i) + j)`.
- Keďže riadky idú hneď za sebou, zápis `xa[0][3]` trafí `xa[1][0]`.

Inicializácia: počet stĺpcov musí byť uvedený, počet riadkov môže chýbať:

```c
double f[][2] = { {1.5, 3.0}, {7.6, 3.8} };
```

## 2. Dynamické dvojrozmerné polia

| definícia | čo to je | tvar |
|---|---|---|
| `int xa[2][3];` | statické pole | pravouhlé |
| `int *xb[2];` | pole 2 ukazovateľov, každý riadok sa alokuje zvlášť | „zubaté“ |
| `int (*xc)[3];` | ukazovateľ na pole troch `int` | pravouhlé |
| `int **xd;` | ukazovateľ na ukazovateľ, alokujú sa ukazovatele aj riadky | „zubaté“ |

```c
xc = malloc(2 * 3 * sizeof(int));           /* jeden blok, riadky za sebou */

xd = (int **) malloc(2 * sizeof(int *));    /* 1. ukazovatele na riadky */
xd[0] = (int *) malloc(3 * sizeof(int));    /* 2. jednotlivé riadky */
xd[1] = (int *) malloc(3 * sizeof(int));
xd[0][2] = 5;
```

Pri `xb` a `xd` riadky nemusia v pamäti nasledovať za sebou a môžu mať rôznu dĺžku – napr. dolný
trojuholník matice, kde riadok `i` má `i + 1` prvkov. `xa` je pamäťovo najúspornejšie (netreba ukazovatele
navyše), ale potrebuje jeden veľký blok; `xd` má navyše ukazovatele a najpomalší prístup k prvkom.

Funkcia, ktorá alokuje maticu:

```c
int **alokuj2D(int riadky, int stlpce)
{
    int **p = (int **) malloc(riadky * sizeof(int *));
    for (int i = 0; i < riadky; i++)
        p[i] = (int *) malloc(stlpce * sizeof(int));
    return p;
}
```

Uvoľňuje sa v opačnom poradí: najprv každý riadok, potom pole ukazovateľov.

```c
for (int i = 0; i < riadky; i++) {
    free(p[i]);
    p[i] = NULL;
}
free(p);
p = NULL;
```

### 2D pole ako parameter

Pri statickom (a pri `xc`) poli musí funkcia poznať počet stĺpcov: `void f(double x[][5], int riadky)` alebo
ekvivalentne `double (*x)[5]`. Prvý rozmer zostáva prázdny, počet riadkov sa odovzdá zvlášť. Pre `int **`
sa odovzdá ukazovateľ a oba rozmery.

::: quiz
Ktoré z polí je „zubaté“ (riadky môžu mať rôznu dĺžku)?
- [ ] `int a[4][4];`
- [ ] `int (*b)[4];`
- [x] `int **c;`
:::

## 3. Rekurzia

Rekurzívna funkcia volá samu seba s upravenými argumentmi. Hodí sa tam, kde sa úloha nad veľkými dátami dá
rozložiť na rovnaké úlohy nad menšími dátami. Každé volanie dostane na zásobníku vlastný rámec s kópiou
lokálnych premenných; po skončení vnoreného volania sa pokračuje v tom predchádzajúcom.

Vnáranie musí skončiť na **triviálnom prípade**, ktorý už samu seba nevolá. Bez neho je rekurzia nekonečná:
každé volanie zaberá miesto na zásobníku, ktorý je obmedzený, a program po chvíli spadne.

```c
int faktorial(int n)
{
    if (n < 2)                  /* triviálny prípad */
        return 1;
    return n * faktorial(n - 1);
}

int nsd(int a, int b)           /* Euklidov algoritmus */
{
    if (b == 0)
        return a;
    return nsd(b, a % b);
}
```

Každá rekurzívna funkcia sa dá prepísať bez rekurzie (cyklom). Volanie funkcie má réžiu (argumenty,
zásobník), preto je napr. rekurzívne `fib(n) = fib(n - 1) + fib(n - 2)` veľmi neefektívne – rovnaké
hodnoty počíta mnohokrát; iteratívna verzia s dvomi premennými je rýchla. Pri ladení pomáha pohľad na
zásobník volaní (call stack) a podmienené breakpointy.

::: quiz
Čo vráti `f(4)`, ak `int f(int n) { if (n == 0) return 0; return n + f(n - 1); }`?
- [ ] 4
- [x] 10
- [ ] 24
> 4 + 3 + 2 + 1 + 0.
:::

## 4. Konštantné premenné (const)

`const` označí premennú, ktorej hodnotu nemožno meniť (read-only). Pomáha predchádzať chybám, zlepšuje
kontrolu typov a optimalizáciu. Konštantu treba inicializovať pri definícii; premenná s `const` je lokálna
v danom súbore.

```c
const double PI = 3.14159;
void vypis(const int *pole, int n);   /* funkcia sľubuje, že pole nezmení */
```

Pri ukazovateľoch záleží na tom, kde `const` stojí:

| zápis | čo sa nedá |
|---|---|
| `const int *p` | meniť hodnotu cez `p` (`*p = 1` je chyba), `p` sa presmerovať dá |
| `int *const p` | presmerovať `p`, hodnotu `*p` meniť možno |
| `const int *const p` | ani jedno |

`const` je „plytké“: konštantnú premennú sa dá zmeniť cez obyčajný (nekonštantný) ukazovateľ, prekladač na
to len upozorní. Reťazcovú konštantu je vhodné uchovávať ako `const char *`. Veľkosť statického poľa sa
neurčuje `const` premennou, ale direktívou `#define`.
