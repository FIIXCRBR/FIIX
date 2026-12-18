Vstup obsahuje neznámy počet celých čísel. Program ich číta, kým `scanf` vracia 1, a ukladá do dynamického poľa.
Pole začína s kapacitou 2 prvky; keď sa zaplní, kapacitu **zdvojnásobí** pomocou `realloc`.

Na konci vypíše:

- `Pocet: ` a počet načítaných čísel,
- `Kapacita: ` a výslednú kapacitu poľa,
- čísla v opačnom poradí oddelené medzerou – prechádzajte ich **ukazovateľom** od konca poľa (nie
  indexom). Ak neprišlo žiadne číslo, tento riadok je prázdny.

Príklad vstupu:

```
5 1 4
2 8
```

Príklad výstupu:

```
Pocet: 5
Kapacita: 8
8 2 4 1 5
```
