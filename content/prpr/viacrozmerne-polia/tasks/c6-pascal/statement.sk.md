Program načíta `n` (1 ≤ n ≤ 30) a vytvorí „zubaté“ pole `int **t` s `n` riadkami, kde riadok `i` (od 0) má
presne `i + 1` prvkov. Naplní ho Pascalovým trojuholníkom: prvý a posledný prvok každého riadku je 1 a
každý ďalší je súčtom dvoch prvkov nad ním: `t[i][j] = t[i - 1][j - 1] + t[i - 1][j]`.

Vypíše riadky trojuholníka (čísla oddelené jednou medzerou, bez odsadenia) a nakoniec uvoľní všetky
riadky aj pole ukazovateľov.

Príklad vstupu:

```
5
```

Príklad výstupu:

```
1
1 1
1 2 1
1 3 3 1
1 4 6 4 1
```
