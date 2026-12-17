Napíšte funkcie `int **alokuj(int r, int s)` a `void uvolni(int **m, int r)`. Program načíta rozmery `r` a `s`
(1 ≤ r, s ≤ 100) a potom `r` riadkov po `s` celých čísel do matice vytvorenej funkciou `alokuj`.

Vypíše maticu tak, že každý prvok zaberá 5 znakov (`%5d`) a za každým riadkom je ešte súčet riadku vo
formáte ` | %d` (medzera, zvislá čiara, medzera, súčet). Pod maticu vypíše riadok so súčtami stĺpcov,
tiež `%5d`. Nakoniec pamäť uvoľní funkciou `uvolni`.

Príklad vstupu:

```
2 3
1 2 3
4 5 6
```

Príklad výstupu:

```
    1    2    3 | 6
    4    5    6 | 15
    5    7    9
```
