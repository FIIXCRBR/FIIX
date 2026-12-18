Vstup obsahuje niekoľko slov (každé najviac 100 znakov, bez medzier) oddelených bielymi znakmi. Pre každé slovo
vypíše program riadok `slovo: ano`, ak je palindróm (číta sa rovnako odpredu aj odzadu), inak
`slovo: nie`. Veľké a malé písmená sa nerozlišujú (použite `tolower` z `ctype.h`), slovo sa však vypíše
tak, ako bolo zadané.

Na kontrolu napíšte funkciu `int je_palindrom(const char *s)` s dvomi indexmi (alebo ukazovateľmi), ktoré
idú od začiatku a od konca.

Príklad vstupu:

```
Anna kajak program
```

Príklad výstupu:

```
Anna: ano
kajak: ano
program: nie
```
