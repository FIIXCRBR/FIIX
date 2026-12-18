Napíšte funkciu `int bit(unsigned int x, int i)`, ktorá vráti hodnotu `i`-teho bitu čísla `x` (použite `>>` a
`&`), a funkciu `void binarne(unsigned int x)`, ktorá vypíše dvojkový zápis `x` bez úvodných núl (pre 0
vypíše `0`).

Program číta nezáporné celé čísla (menšie ako 2³¹) až do konca vstupu a pre každé vypíše riadok
`x = zapis (jednotiek: k)`, kde `k` je počet bitov s hodnotou 1.

Príklad vstupu:

```
4
13
```

Príklad výstupu:

```
4 = 100 (jednotiek: 1)
13 = 1101 (jednotiek: 3)
```
