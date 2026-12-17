Program číta celé čísla až do konca vstupu a každé **pridá na začiatok** spájaného zoznamu (funkcia
`void pridaj(PRVOK **p_zaciatok, int hodnota)`). Vypíše zoznam do jedného riadku (hodnoty oddelené
medzerou) – teda v opačnom poradí, ako prišli.

Potom napíšte funkciu `PRVOK *otoc(PRVOK *zaciatok)`, ktorá zoznam otočí **bez alokovania nových prvkov**
(len presmerovaním ukazovateľov `dalsi`) a vráti nový začiatok. Po otočení vypíše zoznam znova (teraz v
poradí zo vstupu) a do tretieho riadku `Sucet: ` a súčet hodnôt. Ak je vstup prázdny, prvé dva riadky sú
prázdne.

Príklad vstupu:

```
1 2 3 4
```

Príklad výstupu:

```
4 3 2 1
1 2 3 4
Sucet: 10
```
