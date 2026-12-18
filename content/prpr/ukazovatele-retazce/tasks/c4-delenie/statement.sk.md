Napíšte funkciu `int vydel(int a, int b, int *podiel, int *zvysok)`. Ak je `b` nula, vráti 0 a nič
nezmení. Inak do `*podiel` zapíše celočíselný podiel, do `*zvysok` zvyšok a vráti 1.

Program načíta dve celé čísla, zavolá funkciu a vypíše buď `a = b * podiel + zvysok` s dosadenými
hodnotami (napr. `17 = 5 * 3 + 2`), alebo `Neda sa delit nulou`.

Príklad vstupu:

```
17 5
```

Príklad výstupu:

```
17 = 5 * 3 + 2
```
