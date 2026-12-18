Napíšte procedúru `void tabulka(int od, int po)`, ktorá vypíše tabuľku čísel od `od` po `po`: v každom riadku
číslo, jeho druhú a tretiu mocninu, zarovnané doprava na šírku 4, 7 a 10 znakov (formáty `%4d`, `%7d`,
`%10d`, bez medzier medzi nimi). Nad tabuľku vypíše hlavičku tým istým zarovnaním: `n`, `n^2`, `n^3`.

Program načíta `od` a `po` (−100 ≤ od ≤ po ≤ 100) a zavolá `tabulka`.

Príklad vstupu:

```
1 4
```

Príklad výstupu:

```
   n    n^2       n^3
   1      1         1
   2      4         8
   3      9        27
   4     16        64
```
