Prvá téma: čo je algoritmus, ako sa z textu programu stane spustiteľný súbor a základné stavebné kamene
jazyka C (typy, premenné, vstup a výstup, operátory, podmienka `if`).

## 1. Algoritmus a procedurálne programovanie

**Algoritmus** je jednoznačný a konečný postup krokov, ktorý zo vstupu (počiatočného stavu) urobí výstup.
Od dobrého algoritmu čakáme:

- **jednoznačnosť** – každý krok je presne určený;
- **rezultatívnosť** – po konečnom počte krokov dá výsledok;
- **správnosť** – výsledok je vždy korektný;
- **efektívnosť** – čo najmenej času a pamäte (tieto dve požiadavky si často odporujú);
- **determinovanosť** – ďalší krok je vždy jednoznačne daný.

Paradigma je spôsob, ako sa programy píšu. **Procedurálna** paradigma (C, Pascal, COBOL) stavia na
postupnosti príkazov, procedúrach a riadiacich štruktúrach (vetvenie, cykly). Ďalšie paradigmy:
objektovo orientovaná (triedy, objekty – Java, C++), funkcionálna (funkcie, rekurzia – Lisp, Haskell),
logická (predikáty – Prolog).

V procedurálnom programe sa príkazy vykonávajú v poradí, v akom sú napísané, pokiaľ to nezmení vetvenie
alebo cyklus. Údaje ležia v pamäti v **premenných**; premenná je meno pamäťového miesta, ktorého obsah sa
počas behu mení.

## 2. Jazyk C

C je univerzálny jazyk nízkej úrovne: je úsporný, štruktúrovaný a rýchly a vďaka štandardu ANSI C sa
programy dajú preniesť na inú platformu s malými zmenami. Vznikol okolo roku 1971 pod UNIXom; nasledovali
štandardy C89/C90, C99 a novšie (C11, C18…).

C **nemá** výnimky, kontrolu rozsahu poľa (`pole[-567] = 5` sa preloží), automatickú správu pamäte
(garbage collector), objekty ani polymorfizmus. Hodí sa na rýchle výpočty, systémové programy a
mikrokontroléry; menej na webové aplikácie a veľké objektové projekty.

Najmenší program:

```c
#include <stdio.h>

int main(void)
{
    printf("Ahoj, svet!\n");
    return 0;
}
```

## 3. Ako gcc preloží program

Zo súboru `program.c` vznikne spustiteľný súbor v niekoľkých krokoch:

| krok | čo sa deje | príkaz |
|---|---|---|
| predspracovanie | odstránia sa komentáre, vložia sa hlavičkové súbory, rozvinú sa makrá | `gcc -E program.c` |
| kompilácia | preklad do asembleru, kontrola syntaxe | `gcc -S program.c` |
| zostavenie | asembler → objektový súbor `.o` s relatívnymi adresami | `gcc -c program.c` |
| linkovanie | spojenie objektových súborov a knižníc, adresy sa stanú absolútnymi | `gcc program.o` |

Hlavičkový súbor (`.h`) vkladáme, keď používame funkcie z knižnice, napr. `#include <stdio.h>` pre
`printf` a `scanf`. Komentáre sa píšu `/* … */` a nesmú sa vnárať.

::: quiz
Ktorý krok spojí objektové súbory a knižnice do jedného spustiteľného súboru?
- [ ] predspracovanie
- [ ] kompilácia
- [x] linkovanie
> Linker spája `.o` súbory a knižnice a nahradí relatívne adresy absolútnymi.
:::

## 4. Dátové typy a premenné

Typ určuje, aké hodnoty premenná môže mať a aké operácie sa s ňou dajú robiť. Základné typy:

- `char` – znak (ASCII kód), `int` – celé číslo, `float` / `double` – reálne číslo (32 / 64 bitov);
- `bool` (od C99, `#include <stdbool.h>`); v starších verziách je nepravda `0` a pravda nenulová hodnota.

Modifikátory: `unsigned` (bez znamienka, väčší kladný rozsah), `signed` (predvolené), `short`, `long`,
`long long`.

Meno premennej začína písmenom alebo `_`, obsahuje len písmená, číslice a `_`, rozlišuje veľké a malé
písmená a nesmie to byť kľúčové slovo. Mená začínajúce `_` nechávame systému.

```c
int pocet;              /* definícia: typ + meno + pamäť */
double cena = 12.5;     /* definícia s inicializáciou */
char a, b, c = 'x';     /* len c má počiatočnú hodnotu */
pocet = 0;              /* priradenie */
```

::: note
Neinicializovaná lokálna premenná má náhodnú hodnotu (to, čo v pamäti zostalo predtým).
:::

Výraz má hodnotu (`x * 2 + 1`), priradenie je tiež výraz (`y = x * 2 + 1`) a bodkočiarka z neho robí
príkaz. Viacnásobné priradenie `a = b = c = 0;` sa vyhodnocuje sprava. **Globálnu** premennú (mimo
funkcií) vidí celý program, **lokálnu** (v bloku `{ }`) len jej blok.

## 5. Vstup a výstup

Funkcie vstupu a výstupu nie sú súčasťou jazyka, ale štandardnej knižnice (`stdio.h`).

- `getchar()` prečíta jeden znak, `putchar(c)` jeden znak vypíše (pracujú s `int`).
- `printf("formát", hodnoty…)` – formátovaný výstup, `scanf("formát", adresy…)` – formátovaný vstup.

```c
int vek;
scanf("%d", &vek);              /* & = adresa premennej, bez neho program nefunguje */
printf("O rok budes mat %d.\n", vek + 1);
```

Najčastejšie formáty: `%c` znak, `%d` `int`, `%ld` `long`, `%u` `unsigned`, `%f` `float` (v printf aj
`double`), `%lf` `double` v scanf, `%x`/`%X` šestnástkovo, `%o` osmičkovo, `%s` reťazec. Pri `printf` sa
dá zadať počet desatinných miest: `%.2f`. Počet `%` musí sedieť s počtom ďalších argumentov – kompilátor
to nekontroluje. `scanf` pri čítaní čísel preskakuje biele znaky (medzery, tabulátory, nové riadky).

Escape sekvencie: `\n` nový riadok, `\r` návrat na začiatok riadku, `\t` tabulátor, `\\` spätné lomítko, `\'` apostrof,
`\0` nulový znak.

::: quiz
Čo je zle na `scanf("%d", x);`, ak `x` je `int`?
- [ ] chýba `\n` vo formáte
- [x] chýba `&`, scanf potrebuje adresu premennej
- [ ] `%d` sa nedá použiť v scanf
:::

## 6. Operátory

- **aritmetické** `+ - * / %`: delenie dvoch `int` je celočíselné (`13 / 4 == 3`), ak je aspoň jeden
  operand reálny, delenie je reálne; `%` je zvyšok po delení (`13 % 4 == 1`);
- **priraďovacie** `+= -= *= /= %=` (`x += 3` je `x = x + 3`);
- **relačné** `< > <= >= == !=` – výsledok je 1 (pravda) alebo 0; pozor na `=` vs `==` a na porovnávanie
  reálnych čísel (obmedzená presnosť);
- **logické** `&&` (a), `||` (alebo), `!` (nie) – vyhodnocujú sa **skrátene**: v `0 && f()` sa `f()`
  vôbec nezavolá;
- **bitové** `& | ^ ~ << >>` (podrobne v téme o bitových operáciách).

Priorita (od najvyššej): `++ -- !`, potom `* / %`, `+ -`, `< > <= >=`, `== !=`, `&&`, `||` a nakoniec
`=`. Keď si nie ste istí, použite zátvorky. Nepleťte si `&&` s `&` a `||` s `|`.

::: task c1-operatory

## 7. Podmienka if

```c
if (podmienka)
    prikaz;                 /* neúplná forma */

if (podmienka) {
    prikaz_1;
} else {
    prikaz_2;               /* úplná forma */
    prikaz_3;
}
```

Pri vnorených `if` patrí `else` vždy k **najbližšiemu** `if`. Vnorené podmienky sa dajú zlúčiť logickým
výrazom: `if (a == 0 && b == 0)`. Klasická chyba je `if (x = 5)`: to je priradenie, výraz má hodnotu 5,
teda je vždy pravdivý.

::: quiz
Čo vypíše `int x = 0; if (x = 3) printf("A"); else printf("B");`?
- [x] A
- [ ] B
> `x = 3` je priradenie s hodnotou 3, a to je pravda.
:::
