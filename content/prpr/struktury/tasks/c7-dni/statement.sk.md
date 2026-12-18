Definujte `typedef enum { PONDELOK, UTOROK, STREDA, STVRTOK, PIATOK, SOBOTA, NEDELA } DEN;` a pole názvov
`"pondelok"`, `"utorok"`, … , `"nedela"`.

Vstup obsahuje niekoľko celých čísel. Pre každé číslo `k` program vypíše riadok:

- ak `k` nie je z intervalu 0 až 6: `k: neplatny den`,
- inak `k: nazov, nazov_nasledujuceho_dna` a za tým `, vikend`, ak je deň `k` sobota alebo nedeľa.
  Po nedeli nasleduje pondelok.

Na rozhodnutie o víkende použite `switch` nad hodnotou typu `DEN`.

Príklad vstupu:

```
0 5 6
```

Príklad výstupu:

```
0: pondelok, utorok
5: sobota, nedela, vikend
6: nedela, pondelok, vikend
```
