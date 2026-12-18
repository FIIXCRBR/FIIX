Napíšte funkciu `int dalsie_id(void)`, ktorá pri každom volaní vráti o 1 väčšie číslo, začína od 1. Na
zapamätanie hodnoty použite **lokálnu** premennú s triedou `static` (nie globálnu premennú).

Ďalej napíšte funkciu `void zaznam(const char *meno)`, ktorá vypíše `ID: meno`, kde `ID` je výsledok
`dalsie_id()` zarovnaný na 3 cifry s nulami (`%03d`).

Program číta slová (mená bez medzier, najviac 30 znakov) až do konca vstupu a pre každé zavolá `zaznam`. Na
konci vypíše `Spolu: ` a počet mien.

Príklad vstupu:

```
Jana Peter Ola
```

Príklad výstupu:

```
001: Jana
002: Peter
003: Ola
Spolu: 3
```
