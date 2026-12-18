Čas sa ukladá do 16 bitov: najnižších 5 bitov sú **polovice** sekúnd (sekundy / 2, 0–29), ďalších 6 bitov
minúty (0–59) a najvyšších 5 bitov hodiny (0–23).

Definujte bitové pole

```c
typedef struct {
    unsigned sek2 : 5;
    unsigned min  : 6;
    unsigned hod  : 5;
} CAS;
```

Vstup obsahuje riadky dvoch druhov:

- `z hh mm ss` – zbaliť: vypočítajte číslo **bitovými posunmi a `|`** (nie cez bitové pole) a vypíšte ho
  šestnástkovo na 4 cifry veľkými písmenami (`%04X`); nepárne sekundy sa zaokrúhlia nadol na párne,
- `r HEX` – rozbaliť: zo šestnástkového čísla (načítajte formátom `%x`) získajte hodiny, minúty a sekundy
  **maskami a posunmi**, uložte ich do premennej typu `CAS` a vypíšte z nej čas v tvare `hh:mm:ss` (`%02u`).

Príklad vstupu:

```
z 13 45 30
r 6DAF
```

Príklad výstupu:

```
6DAF
13:45:30
```
