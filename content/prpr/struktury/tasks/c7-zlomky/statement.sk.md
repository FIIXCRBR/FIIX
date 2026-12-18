Definujte typ `typedef struct { int cit, men; } ZLOMOK;` a funkcie:

- `ZLOMOK zluc(ZLOMOK a, ZLOMOK b)` – vráti súčet dvoch zlomkov (štruktúra hodnotou),
- `void skrat(ZLOMOK *z)` – zlomok cez ukazovateľ zjednoduší (vydelí čitateľa aj menovateľa ich NSD) a
  zabezpečí, aby menovateľ bol kladný.

Vstup obsahuje dva zlomky v tvare `a/b c/d` (menovatele sú nenulové). Program vypíše súčet v základnom tvare
ako `cit/men`. Ak je výsledok celé číslo (menovateľ 1), vypíše len čitateľa.

**Príklad 1**

Príklad vstupu:

```
1/2 1/3
```

Príklad výstupu:

```
5/6
```

**Príklad 2**

Príklad vstupu:

```
3/4 1/4
```

Príklad výstupu:

```
1
```
