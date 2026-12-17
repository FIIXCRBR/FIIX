Práva súboru sú uložené v bitoch jedného čísla `unsigned int`: `#define CITAT 0x1`, `#define ZAPISAT 0x2`,
`#define SPUSTIT 0x4`, `#define ZMAZAT 0x8`.

Na prvom riadku je počiatočná hodnota práv (desiatkovo, 0–15). Ďalej nasledujú príkazy, každý na samostatnom
riadku: `+X` právo pridá, `-X` právo odoberie, `?X` vypíše `ano` alebo `nie` podľa toho, či je právo
nastavené. Písmeno `X` je `R` (čítať), `W` (zapísať), `X` (spustiť) alebo `D` (zmazať). Na zmenu použite
výhradne operátory `|=`, `&=` a `~`.

Po spracovaní všetkých príkazov vypíše `Prava: ` a výslednú hodnotu desiatkovo a potom v tvare štyroch
znakov `RWXD`, kde nenastavené právo nahradí znakom `-` (napr. `R-X-`).

Príklad vstupu:

```
1
+X
?W
?R
-R
+D
```

Príklad výstupu:

```
nie
ano
Prava: 12 --XD
```
