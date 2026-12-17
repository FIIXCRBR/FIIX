Na prvom riadku je celé číslo `k`. Ďalej nasleduje neznámy počet celých čísel; program ich číta, kým `scanf`
vracia 1, a **pridáva na koniec** spájaného zoznamu (prvok `PRVOK` s položkami `hodnota` a `dalsi`).

Potom napíšte funkciu `int vymaz(PRVOK **p_zaciatok, int k)`, ktorá zo zoznamu odstráni **všetky** prvky s
hodnotou `k` (aj na začiatku a viackrát za sebou), uvoľní ich pamäť a vráti ich počet.

Výstup: v prvom riadku `Odstranenych: ` a počet, v druhom zostávajúce hodnoty oddelené ` -> `, alebo
`prazdny`, ak zoznam ostal prázdny. Nakoniec uvoľnite celý zoznam.

Príklad vstupu:

```
3
3 1 3 3 4 3
```

Príklad výstupu:

```
Odstranenych: 4
1 -> 4
```
