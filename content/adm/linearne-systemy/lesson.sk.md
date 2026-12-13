Na skúške: **áno**, ako záchranný príklad. Sústavu treba vyriešiť Gauss-Jordanovou elimináciou a pri každej
úprave napísať, čo robíte (napr. R₂ − 2R₁ → R₂).

## Lineárna rovnica a sústava

**Lineárna rovnica** v neznámych x₁, …, xₙ má tvar a₁x₁ + a₂x₂ + … + aₙxₙ = b, kde a₁, …, aₙ, b sú čísla.
Neznáme sú len v **prvej mocnine**, nenásobia sa navzájom a nie sú v argumentoch funkcií.

| lineárne ✓ | nelineárne ✗ |
|---|---|
| πx₁ − √2·x₂ = ∛3 (koeficienty môžu byť iracionálne) | x₁x₂ = 3 (súčin neznámych) |
| cos(π/7)·x − 4y = log 3 (cos(π/7) je číslo) | cos x − 4y = 0 (neznáma vo funkcii) |
| y + 5 = 2x + 4² (4² je konštanta) | x^(2/3), x⁻², √y |

**Riešenie** sústavy je n-tica čísel, ktorá spĺňa **všetky** rovnice naraz. Sústava je **konzistentná**, ak má
aspoň jedno riešenie, inak **nekonzistentná**. Každá sústava má buď **žiadne**, alebo **práve jedno**, alebo
**nekonečne veľa** riešení; iná možnosť neexistuje.

Geometricky pre dve neznáme: každá rovnica je priamka. Priamky sú rovnobežné (žiadne riešenie), pretínajú sa
(jedno) alebo splývajú (nekonečne veľa). Pre tri neznáme je každá rovnica rovina.

::: quiz
Môže mať lineárna sústava práve dve riešenia?
- [ ] áno, napr. ako kvadratická rovnica
- [x] nie: keď má dve riešenia, má ich nekonečne veľa
- [ ] áno, ak má dve rovnice
> Ak X₁ a X₂ sú riešenia, tak aj X₁ + c·(X₂ − X₁) je riešenie pre každé číslo c.
:::

## Augmentovaná matica

Sústavu zapíšeme maticovo A·x = b, kde A je **matica koeficientov** a b **stĺpec pravých strán**.
**Augmentovaná (rozšírená) matica** je [A | b]:

2x₁ + 2x₃ = 1\
3x₁ − x₂ + 4x₃ = 7\
6x₁ − x₂ − x₃ = 0

⟶ [[2 0 2 | 1; 3 -1 4 | 7; 6 -1 -1 | 0]]

Chýbajúca neznáma má koeficient **0**. Každý riadok je jedna rovnica, každý stĺpec (okrem posledného) jedna
neznáma.

## Elementárne riadkové operácie

Tieto operácie **nemenia množinu riešení**:

1. výmena dvoch riadkov: Rᵢ ↔ Rⱼ,
2. vynásobenie riadku **nenulovým** číslom: k·Rᵢ → Rᵢ, k ≠ 0,
3. pripočítanie násobku iného riadku: Rᵢ + k·Rⱼ → Rᵢ.

Operáciu píšte vždy vedľa matice. Mení sa len riadok za šípkou, ostatné ostávajú.

::: tip
Jednotku v ľavom hornom rohu bez zlomkov často získate operáciou 3: pre prvý stĺpec −3, 2, 0 dá R₁ + 2R₂
hodnotu −3 + 4 = 1.
:::

::: quiz
Ktorá operácia **nie je** elementárna riadková operácia?
- [ ] R₂ − 5R₁ → R₂
- [ ] R₁ ↔ R₃
- [x] 0·R₂ → R₂
- [ ] (1/2)·R₃ → R₃
> Násobiť riadok smieme len **nenulovým** číslom: násobením nulou by sa stratila rovnica.
:::

## REF a RREF

**Riadkový echelonový tvar (REF):**

- nulové riadky sú na spodku,
- prvý nenulový prvok každého nenulového riadku je **1** (vedúca jednotka),
- vedúca jednotka nižšieho riadku je **vpravo** od vedúcej jednotky riadku nad ním.

**Redukovaný riadkový echelonový tvar (RREF):** REF a navyše v každom stĺpci s vedúcou jednotkou sú **všade inde
nuly**.

REF: [[1 5 -3; 0 1 1; 0 0 0]] RREF: [[1 0 3 1; 0 1 2 4]] ani jedno: [[1 2 3; 0 0 0; 0 0 1]] (nulový riadok
nie je dole)

RREF danej matice je **jednoznačný**, REF nie: rôzne postupnosti úprav môžu dať rôzne REF, pozície vedúcich
jednotiek však ostanú rovnaké.

::: quiz
Je [[1 2 0; 0 1 0; 0 0 0]] v RREF?
- [ ] áno
- [x] nie, len v REF: nad vedúcou jednotkou v 2. stĺpci je 2
- [ ] nie je ani v REF
> Do RREF chýba úprava R₁ − 2R₂ → R₁.
:::

## Čítanie riešenia z RREF

- **Vedúce premenné** sú v stĺpcoch s vedúcou jednotkou, **voľné premenné** v ostatných stĺpcoch.
- Voľné premenné položíme rovné parametrom t, s, … a vedúce z nich vyjadríme.
- Riadok 0 0 … 0 | c s c ≠ 0 znamená rovnicu 0 = c, sústava je **nekonzistentná**.

[[1 0 2 | 3; 0 1 -1 | 1; 0 0 0 | 0]] ⟹ x₁ = 3 − 2t, x₂ = 1 + t, x₃ = t, t ∈ ℝ

Počet parametrov = počet neznámych − počet vedúcich jednotiek. Takýto zápis všetkých riešení sa volá
**všeobecné riešenie** sústavy.

## Gaussova a Gauss-Jordanova eliminácia

1. **Priamy chod (1. fáza):** stĺpec po stĺpci vytvoríme vedúcu jednotku a pod ňou nuly, dostaneme **REF**.
2. Potom buď **spätné dosadenie** (od poslednej rovnice nahor), to je Gaussova eliminácia,
3. alebo **spätný chod (2. fáza):** nuly aj **nad** vedúcimi jednotkami, dostaneme **RREF** a riešenie len
   prečítame. To je Gauss-Jordanova eliminácia.

[[1 1 | 1; 4 3 | 2]] → R₂ − 4R₁ → [[1 1 | 1; 0 -1 | -2]] → −R₂ → [[1 1 | 1; 0 1 | 2]] → R₁ − R₂ →
[[1 0 | -1; 0 1 | 2]]

Riešenie: x = −1, y = 2.

**Počet riešení** prečítame z REF. Nech h(A) je počet nenulových riadkov (hodnosť) a n počet neznámych.

| situácia | výsledok |
|---|---|
| h(A) < h([A ∣ b]) | žiadne riešenie |
| h(A) = h([A ∣ b]) = n | práve jedno riešenie |
| h(A) = h([A ∣ b]) < n | nekonečne veľa, n − h(A) parametrov |

::: quiz
Sústava 3 rovníc s 5 neznámymi je konzistentná. Koľko má riešení?
- [ ] práve jedno
- [x] nekonečne veľa
- [ ] nedá sa povedať, môže mať aj jedno
> Hodnosť je najviac 3 < 5, preto zostanú aspoň 2 voľné premenné.
:::

## Trenažér

Tréner vygeneruje sústavu. Augmentovanú maticu aj každú úpravu píšete sami, ako na papieri: najprv zápis
operácie, potom novú maticu. Kontrola prepočíta každý krok z vašej predchádzajúcej matice a označí políčka,
ktoré nesedia. Akákoľvek správna cesta do RREF je v poriadku. Tlačidlo „Kam ďalej?“ povie len cieľ ďalšieho
kroku (ktorá pozícia má byť 1 alebo 0), nie samotnú operáciu.

::: trainer gauss

## Homogénne sústavy

Sústava A·x = 0 je **vždy konzistentná**: má **triviálne riešenie** x = 0. **Netriviálne** riešenie má práve
vtedy, keď existuje voľná premenná, napríklad vždy, keď je **viac neznámych než rovníc**. Pre štvorcovú maticu A
existuje netriviálne riešenie práve vtedy, keď det A = 0.

Ak má homogénna sústava n neznámych a RREF má r nenulových riadkov, sústava má n − r voľných premenných.
Pozor: nehomogénna sústava s viac neznámymi než rovnicami môže byť nekonzistentná; ak je však konzistentná, má
nekonečne veľa riešení.

::: quiz
Homogénna sústava 4 rovníc so 4 neznámymi má po eliminácii 3 vedúce jednotky. Potom
- [ ] má len triviálne riešenie
- [x] má nekonečne veľa riešení (1 parameter)
- [ ] je nekonzistentná
> Homogénna sústava nemôže byť nekonzistentná. 4 − 3 = 1 voľná premenná.
:::

## Sústavy s parametrom

- Pri parametri (α) robíme elimináciu normálne. Problém nastane, keď **pivot obsahuje parameter** a môže byť 0.
  Rozoberieme prípady: pivot ≠ 0 dáva jedno riešenie; pre pivot = 0 pozrieme pravú stranu (0 = 0 znamená
  nekonečne veľa riešení, 0 = nenulové číslo znamená žiadne).
- Pri pravých stranách a, b, c dostaneme po eliminácii riadok 0 0 0 | výraz v a, b, c. **Podmienka
  konzistentnosti** je výraz = 0.

::: quiz
Po eliminácii dostaneme posledný riadok [[0 0 (α−2)(α+2) | α−2]]. Pre α = 2 sústava
- [ ] nemá riešenie
- [x] má nekonečne veľa riešení
- [ ] má práve jedno riešenie
> Pre α = 2 je riadok 0 0 0 | 0, rovnica zmizne a pribudne voľná premenná. Pre α = −2 je 0 0 0 | −4, žiadne
> riešenie.
:::

