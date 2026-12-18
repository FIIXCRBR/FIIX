Ôsma téma: dynamická dátová štruktúra, ktorá rastie a zmenšuje sa po jednom prvku – spájaný zoznam.

## 1. Štruktúra, ktorá ukazuje sama na seba

Predstavte si rad v čakárni, kde si každý pamätá len to, kto je za ním. Prvok spájaného zoznamu obsahuje
dáta a ukazovateľ na **ďalší** prvok rovnakého typu:

```c
typedef struct prvok {
    int hodnota;
    struct prvok *dalsi;     /* ukazovateľ na rovnakú štruktúru */
} PRVOK;
```

Štruktúra musí byť pomenovaná (`struct prvok`): v čase, keď sa definuje položka `dalsi`, meno typu `PRVOK`
ešte neexistuje, preto `PRVOK *dalsi` vnútri definície nefunguje.

- Zoznam reprezentuje ukazovateľ na **prvý** prvok (začiatok). Prázdny zoznam je `NULL`.
- Posledný prvok nemá nasledovníka: jeho `dalsi` je `NULL`.
- Prvky neležia v pamäti za sebou, spájajú ich ukazovatele. V pamäti je práve toľko prvkov, koľko treba.

Je to lineárna štruktúra (bez vetvenia, na rozdiel od stromu či grafu); jej špeciálnym prípadom je front
a zásobník. Hodí sa na dáta s premenlivou dĺžkou, ktoré sa často menia; „hodnota“ môže byť aj zložitá
štruktúra (napr. študent).

## 2. Prechod zoznamom

Začiatok si treba zapamätať a nemeniť ho; na prechod slúži pomocný ukazovateľ:

```c
PRVOK *akt = zaciatok;
while (akt != NULL) {
    printf("%d ", akt->hodnota);
    akt = akt->dalsi;
}
```

## 3. Vkladanie

Ak funkcia mení začiatok zoznamu (vkladá na začiatok, maže prvý prvok, maže celý zoznam), musí nový začiatok
odovzdať volajúcemu: buď ho **vráti** (`PRVOK *pridaj(PRVOK *zaciatok, …)`), alebo dostane **adresu**
ukazovateľa na začiatok (`PRVOK **p_zaciatok`).

**Na začiatok:** vytvoríme prvok, jeho nasledovníkom bude doterajší začiatok a začiatkom sa stane nový prvok.

```c
void pridaj_na_zaciatok(PRVOK **p_zaciatok, int hodnota)
{
    PRVOK *novy = (PRVOK *) malloc(sizeof(PRVOK));
    novy->hodnota = hodnota;
    novy->dalsi = *p_zaciatok;
    *p_zaciatok = novy;
}
```

**Na koniec:** nový prvok má `dalsi = NULL`; ak je zoznam prázdny, stane sa začiatkom, inak nájdeme
posledný prvok a pripojíme ho za neho. (Ak sa na koniec vkladá často, oplatí sa pamätať si aj ukazovateľ na
posledný prvok.)

```c
void pridaj_na_koniec(PRVOK **p_zaciatok, int hodnota)
{
    PRVOK *novy = (PRVOK *) malloc(sizeof(PRVOK));
    PRVOK *posledny = *p_zaciatok;
    novy->hodnota = hodnota;
    novy->dalsi = NULL;
    if (*p_zaciatok == NULL) {
        *p_zaciatok = novy;
        return;
    }
    while (posledny->dalsi != NULL)
        posledny = posledny->dalsi;
    posledny->dalsi = novy;
}
```

**Za prvok `q`:** `novy->dalsi = q->dalsi; q->dalsi = novy;` – v tomto poradí, inak by sme stratili zvyšok
zoznamu.

## 4. Mazanie

**Prvý prvok:** zapamätáme si ho v pomocnej premennej, začiatok posunieme na nasledovníka a pôvodný prvý
prvok uvoľníme.

```c
void zmaz_zaciatok(PRVOK **p_zaciatok)
{
    PRVOK *akt;
    if (p_zaciatok == NULL || *p_zaciatok == NULL)
        return;
    akt = *p_zaciatok;
    *p_zaciatok = akt->dalsi;
    free(akt);
}
```

**Prvok uprostred:** nájdeme jeho **predchodcu**, v ňom presmerujeme `dalsi` na nasledovníka mazaného prvku
a mazaný prvok uvoľníme.

**Celý zoznam:** opakovane mažeme prvý prvok, kým zoznam nie je prázdny.

::: quiz
V akom poradí treba urobiť kroky pri vkladaní prvku `novy` za prvok `q`?
- [x] najprv `novy->dalsi = q->dalsi;`, potom `q->dalsi = novy;`
- [ ] najprv `q->dalsi = novy;`, potom `novy->dalsi = q->dalsi;`
> Opačné poradie by nastavilo `novy->dalsi` na `novy` a zvyšok zoznamu by sa stratil.
:::

## 5. Varianty

- Pomocná štruktúra `typedef struct { PRVOK *prvy; PRVOK *posledny; } ZOZNAM;` drží začiatok aj koniec
  (a napr. počet prvkov); funkciám sa potom posiela ukazovateľ na `ZOZNAM`.
- **Obojsmerný** zoznam má v každom prvku aj ukazovateľ `pred` na predchodcu, dá sa prechádzať oboma
  smermi. Pri vkladaní a mazaní treba aktualizovať ukazovatele až troch prvkov (vľavo, aktuálny, vpravo).
- **Kruhový** zoznam: posledný prvok ukazuje späť na prvý. Prechod môže začať kdekoľvek a končí, keď sa
  vrátime k vstupnému prvku.

## 6. Spájaný zoznam alebo dynamické pole?

| spájaný zoznam | dynamické pole |
|---|---|
| veľkosť sa ľahko mení | zväčšovanie je náročné |
| vkladanie a mazanie je lacné | vkladanie a mazanie posúva prvky |
| prístup k `i`-temu prvku vyžaduje prechod od začiatku (zlé pre triedenie, binárne vyhľadávanie) | priamy prístup k `i`-temu prvku |
| pri každom prvku je ukazovateľ navyše | poloprázdne pole plytvá pamäťou |

Časté chyby: zle prepojené ukazovatele, prístup na `NULL` pri práci s prvým alebo posledným prvkom,
prepísanie ukazovateľa skôr, než sa použil (strata zvyšku zoznamu, memory leak), nesprávne uvoľnenie. Pri
ladení pomôže nakresliť si zoznam na papier, vypisovať adresy a obsah prvkov, krokovať program a nástroj
`valgrind`.
