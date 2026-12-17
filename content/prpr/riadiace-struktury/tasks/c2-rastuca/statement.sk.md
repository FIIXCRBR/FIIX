Na prvom riadku je `N` (2 ≤ N ≤ 50), potom `N` celých čísel. Program ich načíta do poľa a zistí:

- či je postupnosť **ostro rastúca** (každé číslo je väčšie ako predchádzajúce) – vypíše `rastuca`,
- inak či je **ostro klesajúca** – vypíše `klesajuca`,
- inak vypíše `ani jedno` a do ďalšieho riadku index prvého prvku (od 0), na ktorom sa porušila
  monotónnosť podľa prvých dvoch prvkov. Ak sú prvé dva prvky rovnaké, vypíše index `1`.

Príklad: pre `1 4 6 5 8` sa prvé dva prvky zväčšujú, porušenie je na indexe 3.

**Príklad 1**

Príklad vstupu:

```
5
1 4 6 5 8
```

Príklad výstupu:

```
ani jedno
3
```

**Príklad 2**

Príklad vstupu:

```
4
1 2 3 10
```

Príklad výstupu:

```
rastuca
```
