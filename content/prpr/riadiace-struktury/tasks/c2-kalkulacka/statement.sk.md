Vstupom je jeden riadok v tvare `a op b`, kde `a` a `b` sú celé čísla a `op` je jeden zo znakov `+ - * / %`
(medzi nimi sú medzery). Program pomocou `switch` vypočíta výsledok a vypíše ho v tvare `a op b = vysledok`
(delenie je celočíselné).

Ak je operátor `/` alebo `%` a `b` je nula, vypíše `Delenie nulou`. Ak operátor nie je z uvedených znakov,
vypíše `Neznamy operator`.

Tip: znak operátora načítate formátom `" %c"` (medzera pred `%c` preskočí biele znaky).

**Príklad 1**

Príklad vstupu:

```
7 * 6
```

Príklad výstupu:

```
7 * 6 = 42
```

**Príklad 2**

Príklad vstupu:

```
17 % 5
```

Príklad výstupu:

```
17 % 5 = 2
```

**Príklad 3**

Príklad vstupu:

```
9 / 0
```

Príklad výstupu:

```
Delenie nulou
```
