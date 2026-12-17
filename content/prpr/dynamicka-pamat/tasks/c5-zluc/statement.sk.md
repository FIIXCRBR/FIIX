Napíšte funkciu `int *zluc(const int *a, int na, const int *b, int nb)`, ktorá dostane dve vzostupne
usporiadané polia, alokuje nové pole veľkosti `na + nb` a zlúči do neho prvky oboch polí tak, aby bolo tiež
usporiadané. Funkcia vráti adresu nového poľa (alebo `NULL`, ak sa alokácia nepodarí).

Vstup: na prvom riadku `na` a potom `na` čísel, na druhom `nb` a potom `nb` čísel (0 ≤ na, nb ≤ 1000, obe
postupnosti sú neklesajúce). Program vypíše zlúčené pole do jedného riadku, prvky oddelené medzerou, a všetku
alokovanú pamäť uvoľní.

Príklad vstupu:

```
4 1 3 5 7
3 2 3 10
```

Príklad výstupu:

```
1 2 3 3 5 7 10
```
