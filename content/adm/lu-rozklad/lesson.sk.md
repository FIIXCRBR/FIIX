Na skúške: **LU rozklad** (riešenie sústavy alebo inverzná matica).

## LU rozklad

Štvorcovú maticu rozložíme na súčin **dolnej** a **hornej** trojuholníkovej matice A = LU. Rozklad existuje, ak sa dá A upraviť na riadkový echelonový tvar **bez výmeny riadkov**. Nie je jednoznačný.

**Postup:**

1. Upravte A na REF U bez výmen. Zapamätajte si násobitele, ktoré vytvorili vedúce jednotky, aj násobitele, ktoré vytvorili nuly pod nimi.
2. Na diagonálu L dajte **prevrátenú hodnotu** násobiteľa, ktorý vytvoril vedúcu jednotku.
3. Pod diagonálu L dajte **opačné číslo** k násobiteľu, ktorý vytvoril nulu na tom mieste.

U má teda jednotky na diagonále a L pivoty. V domácej úlohe sa tento tvar volá **Crout**. Tvar **Doolittle** má jednotky na diagonále L:

| metóda | L | U |
|---|---|---|
| **Crout** | na diagonále pivoty | jednotky na diagonále |
| **Doolittle** | jednotky na diagonále | na diagonále pivoty |

[[2 1; 6 8]] —(1/2 R₁)→ [[1 1/2; 6 8]] —(R₂ − 6R₁)→ [[1 1/2; 0 5]] —(1/5 R₂)→ [[1 1/2; 0 1]] = U, L = [[2 0; 6 5]]

Medzi tvarmi sa prechádza presunutím diagonály. **Rozklad LDU:** A = L'DU, kde L' aj U majú jednotky na diagonále a D je diagonálna. Doolittle je L'(DU), Crout je (L'D)U.

> Ak sa počas eliminácie objaví na pozícii pivota **0**, LU rozklad bez výmeny riadkov neexistuje. Riadky vymeníme vopred:
> **rozklad PLU**, PA = LU, kde P je permutačná matica. Sústava má potom tvar LUx = Pb.

## Využitie LU rozkladu

**Sústava** Ax = b ↔ LUx = b:
1. označíme y = Ux,
2. vyriešime Ly = b **dopredným dosadením** (zhora nadol),
3. vyriešime Ux = y **spätným dosadením** (zdola nahor).

Výhoda: rozklad oddelí A od b, pri mnohých pravých stranách sa počíta len raz.

- **Inverzia:** A⁻¹ = (LU)⁻¹ = U⁻¹L⁻¹.
- **Determinant:** detA = detL·detU = súčin diagonál; pri Doolittlovi detL = 1, pri Croutovi detU = 1.

::: quiz
Doolittlov rozklad má U s diagonálou 2, −3, 4. Aký je detA?
- [ ] 3
- [x] −24
- [ ] 24
> detL = 1 (jednotky na diagonále), detU = 2·(−3)·4 = −24.
:::

## LU rozklad bez chýb

1. Upravte A na REF **bez výmeny riadkov**. Vedúce jednotky robia z U maticu s jednotkami na diagonále.
2. Do L zapisujte: na diagonálu prevrátenú hodnotu násobiteľa vedúcej jednotky, pod diagonálu opačné číslo k násobiteľu, ktorý vytvoril nulu.
3. Ly = b zhora nadol, Ux = y zdola nahor.
4. **Skúška:** LU dá A, detA = súčin diagonály L.

V domácej úlohe sa tento tvar volá Crout. Doolittle má jednotky na diagonále L a dostanete ho presunutím diagonály do U.

Jeden rozklad poslúži pre viac pravých strán: stĺpec A⁻¹ dostanete z pravej strany eⱼ.

**Nulový pivot neznamená singulárnu maticu.** Ak druhý pivot vyjde t − 2, rozklad bez výmeny pri t = 2 neexistuje, ale matica môže byť regulárna: stačí rozklad PLU, PA = LU. Singulárna je až vtedy, keď nulový ostane pivot po všetkých možných výmenách.

::: quiz
Pri R₃ → R₃ + 2R₁, ktorá robí nulu na pozícii (3, 1), je prvok L na tej pozícii
- [ ] 2
- [x] −2
- [ ] 1/2
> Do L ide opačné číslo k násobiteľu 2. Znamienko je najčastejšia chyba.
:::

::: trainer lu
