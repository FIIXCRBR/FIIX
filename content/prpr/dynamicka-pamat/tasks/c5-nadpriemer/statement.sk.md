Na prvom riadku je počet čísel `n` (1 ≤ n ≤ 100000), na druhom `n` celých čísel. Program alokuje pre čísla pole
pomocou `malloc` (skontrolujte `NULL`), načíta ich a vypíše:

- `Priemer: ` a aritmetický priemer na dve desatinné miesta,
- `Nad priemerom: ` a čísla väčšie ako priemer v pôvodnom poradí, oddelené medzerou (ak také nie sú, za
  dvojbodkou nič nie je).

Nakoniec pamäť uvoľnite.

Príklad vstupu:

```
5
3 9 4 10 1
```

Príklad výstupu:

```
Priemer: 5.40
Nad priemerom: 9 10
```
