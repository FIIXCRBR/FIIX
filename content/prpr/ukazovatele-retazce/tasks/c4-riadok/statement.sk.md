Program načíta jeden riadok textu (najviac 200 znakov) funkciou `fgets` a odstráni z neho koncový znak
`'\n'`, ak tam je. Potom vypíše:

1. riadok, v ktorom sú všetky písmená veľké (`toupper`),
2. `Pismen: `, `Cislic: ` a `Inych: ` s počtami (oddelené čiarkou a medzerou, pozri príklad), pričom
   „iné“ sú všetky ostatné znaky vrátane medzier,
3. `Dlzka: ` a dĺžku riadku (`strlen`).

Príklad vstupu:

```
Ahoj, mam 3 macky a 12 rybiciek!
```

Príklad výstupu:

```
AHOJ, MAM 3 MACKY A 12 RYBICIEK!
Pismen: 21, Cislic: 3, Inych: 8
Dlzka: 32
```
