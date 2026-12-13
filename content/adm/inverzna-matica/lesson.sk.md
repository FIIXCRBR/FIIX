## Vlastnosti maticových operácií

Pre matice vhodných rozmerov a skaláry a, b platí:

| sčítanie a skaláry | násobenie | transpozícia |
|---|---|---|
| A+B = B+A | (AB)C = A(BC) | (Aᵀ)ᵀ = A |
| (A+B)+C = A+(B+C) | A(B±C) = AB±AC | (A±B)ᵀ = Aᵀ±Bᵀ |
| (a+b)C = aC+bC | (B+C)A = BA+CA | (aC)ᵀ = aCᵀ |
| a(bC) = (ab)C | a(BC) = (aB)C = B(aC) | (AB)ᵀ = BᵀAᵀ |

Nulová matica: A+0 = A, A0 = 0. Jednotková: AI = IA = A.
**Neplatí** komutatívnosť AB = BA ani krátenie (AB = AC ⇏ B = C).

## Inverzná matica

Štvorcová matica A je **invertibilná (regulárna)**, ak existuje A⁻¹ s
AA⁻¹ = A⁻¹A = I. Inak je **singulárna**. Inverzia je jednoznačná.

**Vzorec pre 2 × 2:**

[[a b; c d]]⁻¹ = 1/(ad−bc)[[d −b; −c a]], ad − bc ≠ 0

(prvky na diagonále vymeníme, mimo diagonály zmeníme znamienko, vydelíme determinantom).

::: quiz
Je [[2 −4; −4 8]] invertibilná?
- [ ] áno, inverzia je 1/16[[8 4; 4 2]]
- [x] nie, ad − bc = 16 − 16 = 0
- [ ] áno, lebo nemá nulový riadok
> Riadky sú lineárne závislé (R₂ = −2R₁), determinant je 0.
:::

**Vlastnosti** (pre invertibilné A, B a k ≠ 0):

- (A⁻¹)⁻¹ = A, (Aᵀ)⁻¹ = (A⁻¹)ᵀ,
- (AB)⁻¹ = B⁻¹A⁻¹ a (ABC)⁻¹ = C⁻¹B⁻¹A⁻¹ — **poradie sa otočí**,
- (kA)⁻¹ = 1/kA⁻¹, A⁻ⁿ = (A⁻¹)ⁿ = (Aⁿ)⁻¹.

**Hľadanie A z inverzie:** invertujte obe strany. Z (7A)⁻¹ = M dostaneme
7A = M⁻¹, A = 1/7M⁻¹. Z (I+2A)⁻¹ = M:
A = 1/2(M⁻¹ − I).

**Rovnice s maticami:** násobte zľava alebo sprava a **zachovajte poradie**:
AXB = C ⇒ X = A⁻¹CB⁻¹ (nie A⁻¹B⁻¹C!).

::: quiz
Z rovnice AXB = C (A, B invertibilné) vyplýva
- [ ] X = CA⁻¹B⁻¹
- [x] X = A⁻¹CB⁻¹
- [ ] X = A⁻¹B⁻¹C
> Zľava vynásobíme A⁻¹ a sprava B⁻¹: A⁻¹AXBB⁻¹ = X.
:::

## Polynóm matice

Pre p(x) = a₀ + a₁x + … + aₘx^(m) definujeme p(A) = a₀I + a₁A + … + aₘA^(m)
— **konštantu násobíme maticou I**. Lebo mocniny A navzájom komutujú, platí
p(x) = p₁(x)p₂(x) ⇒ p(A) = p₁(A)p₂(A), napr. A² − 9I = (A+3I)(A−3I).

::: quiz
p(x) = x² − 2x + 3. Čomu sa rovná p(A)?
- [ ] A² − 2A + 3
- [x] A² − 2A + 3I
- [ ] (A − 3I)(A + I)
> K matici nemožno pripočítať číslo — konštanta 3 sa zmení na 3I.
:::

## Elementárne matice

**Elementárna matica** vznikne z Iₙ **jednou** elementárnou riadkovou operáciou. Vynásobenie
EA (zľava) urobí s A tú istú operáciu.

| operácia | príklad E (3 × 3) | E⁻¹ |
|---|---|---|
| výmena R₁ rightarrow R₃ | [[0 0 1; 0 1 0; 1 0 0]] | tá istá výmena |
| R₂ → 5R₂ | [[1 0 0; 0 5 0; 0 0 1]] | R₂ → 1/5R₂ |
| R₃ → R₃ − 2R₁ | [[1 0 0; 0 1 0; −2 0 1]] | R₃ → R₃ + 2R₁ |

Elementárna matica je vždy invertibilná a jej inverzia je tiež elementárna, je to opačná operácia.
Matica, ktorá vznikne **dvoma** operáciami (napr. −1 na diagonále a zároveň výmena), elementárna nie je.

::: quiz
Je [[−5 1; 1 0]] elementárna?
- [x] nie — nedá sa získať z I₂ jednou operáciou
- [ ] áno, výmena riadkov
- [ ] áno, pripočítanie násobku
> Výmena dá [[0 1; 1 0]]; prvok −5 by vyžadoval ešte ďalšiu operáciu.
:::

## Výpočet inverzie elimináciou

Upravujeme [A | I] riadkovými operáciami, kým vľavo nie je I:

[A | I] ⟶ [I | A⁻¹]

Ak sa vľavo objaví **nulový riadok**, A nie je invertibilná.

Prečo to funguje: ak Eₖ⋯E₂E₁A = I, potom
A⁻¹ = Eₖ⋯E₁ a A = E₁⁻¹E₂⁻¹⋯Eₖ⁻¹ —
každá invertibilná matica je **súčin elementárnych matíc**.

**Ekvivalentné tvrdenia** pre štvorcovú A (n × n):
A je invertibilná ⇔ RREF(A) = I ⇔ Ax = 0 má len triviálne riešenie
⇔ Ax = b má jediné riešenie pre každé b ⇔ A je súčin elementárnych matíc
⇔ detA ≠ 0.

**Riadková ekvivalencia:** A ∼ B, ak sa B dá získať z A riadkovými operáciami,
t.j. B = CA pre nejakú invertibilnú C (súčin elementárnych matíc). Dve matice sú
riadkovo ekvivalentné práve vtedy, keď majú rovnaký RREF.

::: quiz
Pri úprave [A | I] vyšiel vľavo riadok [0 0 0]. Čo to znamená?
- [ ] treba vymeniť riadky a pokračovať
- [x] A nie je invertibilná
- [ ] A⁻¹ má nulový riadok
> Nulový riadok znamená, že RREF(A) ≠ I.
:::

## Sústavy cez inverznú maticu

Ak je A **štvorcová a invertibilná**, sústava Ax = b má jediné riešenie

x = A⁻¹b.

Výhoda: pre viac pravých strán stačí jedna inverzia. Rovnako dobre môžeme naraz eliminovať [A | b₁ | b₂]. Ak A nie je štvorcová alebo je singulárna,
metóda sa použiť nedá — sústava má vtedy žiadne alebo nekonečne veľa riešení (riešime elimináciou).

**Platí:** pri štvorcových maticiach stačí overiť jednu stranu: ak BA = I, potom už B = A⁻¹. Ak je súčin AB štvorcových matíc invertibilný, sú invertibilné aj A a B.

::: quiz
Homogénna sústava Ax = 0 s invertibilnou A má
- [x] len triviálne riešenie x = A⁻¹0 = 0
- [ ] nekonečne veľa riešení
- [ ] žiadne riešenie
> Netriviálne riešenie by existovalo len pre singulárnu A.
:::

::: trainer inverzna
