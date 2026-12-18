Definujte štruktúru `STUDENT` s položkami `meno` (reťazec do 30 znakov bez medzier), `rocnik` (celé číslo 1–3)
a `priemer` (reálne číslo).

Na prvom riadku je počet študentov `n` (1 ≤ n ≤ 100), potom `n` riadkov v tvare `meno rocnik priemer`.
Program ich uloží do statického poľa štruktúr a vypíše:

- `Najlepsi: ` a meno študenta s najmenším priemerom (pri zhode prvého z nich) a jeho priemer na 2
  desatinné miesta v zátvorke, napr. `Najlepsi: Eva (1.20)`,
- pre ročníky 1, 2, 3 riadok `Rocnik R: P studentov` (aj keď je `P` nula).

Príklad vstupu:

```
4
Jan 1 2.35
Eva 2 1.2
Peter 1 1.9
Zuzana 3 1.2
```

Príklad výstupu:

```
Najlepsi: Eva (1.20)
Rocnik 1: 2 studentov
Rocnik 2: 1 studentov
Rocnik 3: 1 studentov
```
