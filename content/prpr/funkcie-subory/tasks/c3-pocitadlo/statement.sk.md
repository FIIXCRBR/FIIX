Program číta štandardný vstup po znakoch funkciou `getchar()` až po `EOF` (takto by čítal aj súbor
presmerovaný cez `program < subor.txt`). Vypíše štyri riadky:

- `Znakov: ` a počet všetkých znakov okrem znakov nového riadku `\n`,
- `Riadkov: ` a počet znakov `\n`,
- `Cislic: ` a počet číslic `0`–`9`,
- `Medzier: ` a počet medzier.

Príklad vstupu:

```
Ahoj svet 2026
C je fajn
```

Príklad výstupu:

```
Znakov: 23
Riadkov: 2
Cislic: 4
Medzier: 4
```
