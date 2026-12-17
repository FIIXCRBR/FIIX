Vstup obsahuje slová (najviac 30 znakov, bez medzier). Program ich vkladá do spájaného zoznamu tak, aby bol
**stále** abecedne usporiadaný podľa `strcmp` (nové slovo sa vloží na správne miesto: na začiatok, doprostred
alebo na koniec). Ak sa rovnaké slovo už v zozname nachádza, nevloží ho znova, ale zvýši jeho počítadlo.

Prvok zoznamu obsahuje `char slovo[31]`, `int pocet` a ukazovateľ na ďalší prvok.

Na konci vypíše každé slovo na samostatný riadok v tvare `slovo pocet` a zoznam uvoľní.

Príklad vstupu:

```
pes macka pes ryba aligator macka pes
```

Príklad výstupu:

```
aligator 1
macka 2
pes 3
ryba 1
```
