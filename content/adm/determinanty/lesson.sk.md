Na skúške: **Cramerovo pravidlo**.

## Determinant 2×2 a 3×3

Determinant je **číslo** priradené **štvorcovej** matici. Pre nečtvorcovú maticu nie je definovaný.

det[[a b; c d]] = [[a b; c d]] = ad − bc

**Pravidlo šípok, Sarrusovo pravidlo (len 3 × 3!):** pripíšeme prvé dva stĺpce, sčítame súčiny troch diagonál zľava hore
doprava dole a odčítame súčiny troch diagonál sprava hore doľava dole:

[[a₁₁ a₁₂ a₁₃; a₂₁ a₂₂ a₂₃; a₃₁ a₃₂ a₃₃]] =
a₁₁a₂₂a₃₃ + a₁₂a₂₃a₃₁ + a₁₃a₂₁a₃₂ − a₁₃a₂₂a₃₁ − a₁₁a₂₃a₃₂ − a₁₂a₂₁a₃₃

::: quiz
Dá sa Sarrusovo pravidlo použiť pre maticu 4 × 4?
- [ ] áno, pripíšeme tri stĺpce
- [x] nie, platí len pre 3 × 3 — pre väčšie matice rozvoj alebo redukcia
- [ ] áno, ak má matica veľa núl
> Pre 4 × 4 má determinant 24 členov, Sarrus by dal len 8.
:::

## Minory, kofaktory a rozvoj

- **Minor** Mᵢⱼ = determinant matice, ktorá vznikne vyškrtnutím i-teho riadku a j-teho stĺpca.
- **Kofaktor** (algebraický doplnok) Cᵢⱼ = (−1)^(i+j)Mᵢⱼ — znamienka podľa šachovnice
  [[+ − +; − + −; + − +]].

Determinant sa dá **definovať** práve rozvojom. **Rozvoj podľa kofaktorov (Laplaceov rozvoj)** podľa i-teho riadku alebo j-teho stĺpca:

detA = Σⱼ₌₁ⁿ aᵢⱼCᵢⱼ = Σᵢ₌₁ⁿ aᵢⱼCᵢⱼ

Výsledok nezávisí od výberu riadku/stĺpca → vyberte ten s **najviac nulami** (nulové prvky netreba počítať).

[[−3 0 7; 2 5 1; −1 0 5]] = 5·(−1)²⁺²[[−3 7; −1 5]] = 5(−15+7) = −40

::: quiz
Pri rozvoji podľa 2. riadku matice 3 × 3 majú kofaktory C₂₁, C₂₂, C₂₃ znamienka
- [ ] +, −, +
- [x] −, +, −
- [ ] +, +, +
> (−1)²⁺¹ = −1, (−1)²⁺² = +1, (−1)²⁺³ = −1.
:::

## Špeciálne prípady — spamäti

- **trojuholníková** (aj diagonálna) matica: det = súčin prvkov na diagonále, detI = 1,
- **nulový riadok/stĺpec** → det = 0,
- **dva rovnaké alebo úmerné riadky** (stĺpce) → det = 0; všeobecne: lineárne závislé riadky → 0,
- **elementárne matice**: výmena riadkov → −1, kRᵢ → k, Rᵢ + kRⱼ → 1.

## Riadkové operácie a determinant

| operácia | čo sa stane s det |
|---|---|
| výmena dvoch riadkov | zmení **znamienko** |
| vynásobenie riadku číslom k | vynásobí sa k (pri vytknutí: det = k· nový) |
| pripočítanie násobku iného riadku | **nezmení sa** |

Rovnako to platí pre stĺpce. **Metóda riadkovej redukcie:** upravíme na trojuholníkovú maticu, sledujeme výmeny a vytknuté
čísla, determinant = (znamienko) · (vytknuté čísla) · (súčin diagonály).

[[3 −6 9; −2 7 −2; 0 1 5]] = 3[[1 −2 3; −2 7 −2; 0 1 5]]
= 3[[1 −2 3; 0 3 4; 0 1 5]] = 3·1·(15−4) = 33

::: quiz
detA = −6 (3 × 3). Akú hodnotu má determinant, ak prvý riadok presunieme na koniec (riadky 2, 3, 1)?
- [ ] 6
- [x] −6
- [ ] −18
> Presun prvého riadku na koniec = dve výmeny, znamienko sa zmení dvakrát.
:::

## Ďalšie vlastnosti

Pre štvorcové matice n × n:

| | |
|---|---|
| det(Aᵀ) = detA | riadky a stĺpce sú rovnocenné |
| det(AB) = detA·detB | ale det(A+B) ≠ detA + detB |
| det(kA) = kⁿdetA | **každý** z n riadkov sa násobí k |
| det(A⁻¹) = 1/(detA) | |
| A je invertibilná ⇔ detA ≠ 0 | |
| blokovo trojuholníková: det[[A C; 0 B]] = detAdetB | A, B štvorcové |

**Platí:** ak sa matice A, B, C líšia len jedným riadkom a ten riadok C je súčtom riadkov A a B, potom detC = detA + detB. Nie je to det(A + B).

::: quiz
A je 3 × 3 a detA = 4. Čomu sa rovná det(2A)?
- [ ] 8
- [x] 32
- [ ] 16
> 2³· 4 = 32 — násobí sa každý z troch riadkov.
:::

## Determinant s parametrom

Pri det(A) = 0 s neznámou λ alebo x dostaneme **polynomickú rovnicu**. Napr.
[[λ−2 1; −5 λ+4]] = (λ−2)(λ+4)+5 = λ²+2λ−3 = (λ+3)(λ−1),
teda λ ∈ {−3, 1}. Pri trojuholníkovej matici sú korene priamo prvky diagonály.
(Tento postup sa vráti pri **vlastných číslach**.)

::: quiz
Pre aké x je [[x−3 5 −19; 0 x−1 6; 0 0 x−2]] = 0?
- [ ] len x = 3
- [x] x ∈ {1, 2, 3}
- [ ] x ∈ {−1, −2, −3}
> Matica je horná trojuholníková: det = (x−3)(x−1)(x−2).
:::

::: trainer determinant

## Adjungovaná matica a Cramerovo pravidlo

**Adjungovaná matica** (adjoint) je transponovaná matica kofaktorov: adj(A) = [Cᵢⱼ]ᵀ. Platí
Aadj(A) = det(A) I, preto

A⁻¹ = 1/(detA)adj(A).

**Cramerovo pravidlo:** ak detA ≠ 0, sústava Ax = b má riešenie
xⱼ = (detAⱼ)/(detA), kde Aⱼ je A s j-tym stĺpcom nahradeným b.

::: quiz
Pri adjungovanej matici sa často zabúda na
- [ ] násobenie determinantom
- [x] transpozíciu matice kofaktorov
- [ ] výmenu riadkov
> adj(A)ᵢⱼ = Cⱼᵢ — kofaktor z riadku j a stĺpca i.
:::

## Determinant 7×7

Rozpisovať 7! = 5040 členov sa nedá. Stratégia:

1. **Hľadajte riadok alebo stĺpec s jediným nenulovým prvkom** a rozvíjajte. Rozmer klesne o 1, pozor na znamienko (−1)^(i+j).
2. **Hľadajte skryté bloky:** ktoré riadky používajú len tie isté stĺpce? Ak pre skupinu indexov riadky aj stĺpce tvoria uzavretý blok, determinant je súčin determinantov blokov.
3. **Rovnaké preusporiadanie riadkov aj stĺpcov** znamienko nemení. Rôzne preusporiadanie: znamienko je súčin znamienok oboch permutácií.
4. **Vlastnosti:** det(kA) = k⁷detA, det(Aᵀ) = detA, det(adjA) = (detA)ⁿ⁻¹.

det[[1 0 2; 0 5 0; 3 0 4]] = 5·[[1 2; 3 4]] = −10

Prostredný riadok a stĺpec tvoria blok, zvyšok druhý blok.

::: quiz
Aké znamienko má člen s prvkom na pozícii (3, 6) pri rozvoji?
- [x] −
- [ ] +
> (−1)³⁺⁶ = (−1)⁹ = −1.
:::

::: quiz
Matica 7 × 7 má jednotky len na vedľajšej diagonále. Aký je jej determinant?
- [ ] 1
- [x] −1
- [ ] 0
> Riadky treba preusporiadať 3 výmenami (1↔7, 2↔6, 3↔5), znamienko je (−1)³.
:::

::: trainer cramer
