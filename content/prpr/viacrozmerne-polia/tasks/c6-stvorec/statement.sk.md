Program pracuje so statickým poľom `int a[N][N]` pre `#define N 20`. Načíta `n` a ak `n < 1` alebo `n > N`,
vypíše `Zly rozmer` a skončí. Inak načíta `n × n` celých čísel do ľavého horného rohu poľa.

Napíšte funkcie `int hlavna(int a[][N], int n)` a `int vedlajsia(int a[][N], int n)` pre súčet hlavnej
(`a[i][i]`) a vedľajšej (`a[i][n - 1 - i]`) uhlopriečky a funkciu `int symetricka(int a[][N], int n)`,
ktorá vráti 1, ak `a[i][j] == a[j][i]` pre všetky `i`, `j`.

Výstup: `Hlavna: `, `Vedlajsia: ` so súčtami a potom `symetricka` alebo `nesymetricka`.

Príklad vstupu:

```
3
1 2 3
2 5 6
3 6 9
```

Príklad výstupu:

```
Hlavna: 15
Vedlajsia: 11
symetricka
```
