## Vektory

**Vektor** v ℝⁿ je usporiadaná n-tica čísel. Zapisujeme ho ako **riadkový** vektor
(v₁, v₂, …, vₙ) alebo ako **stĺpcový** vektor (matica n × 1). Vektor je špeciálny prípad matice.

| operácia | zápis | výsledok |
|---|---|---|
| súčet | u+v = (u₁+v₁, …, uₙ+vₙ) | vektor |
| násobok skalárom | kv = (kv₁, …, kvₙ) | vektor |
| skalárny súčin | u·v = u₁v₁ + … + uₙvₙ | **číslo** |
| dĺžka (norma) | ‖v‖ = √(v₁²+…+vₙ²) = √(v·v) | číslo ≥ 0 |

Ak u·v = 0, vektory sú **kolmé (ortogonálne)**. Sčítať sa dajú len vektory rovnakej dĺžky.

**Lineárna kombinácia** vektorov je k₁v₁ + … + kᵣvᵣ. **Jednotkový vektor** má dĺžku 1; z nenulového v ho dostaneme ako 1/(‖v‖)v. Vzdialenosť bodov je d(u, v) = ‖u − v‖ a platí ‖ kv‖ = |k| ‖v‖.

::: quiz
Aký je skalárny súčin u = (2, −1, 3) a v = (1, 4, 2)?
- [ ] (2, −4, 6)
- [x] 4
- [ ] 12
- [ ] nedá sa vypočítať
> 2·1 + (−1)·4 + 3·2 = 2 − 4 + 6 = 4. Skalárny súčin je číslo, nie vektor.
:::

## Matica — základné pojmy

**Matica rozmeru m × n** má m riadkov a n stĺpcov. Prvok v i-tom riadku a j-tom stĺpci je aᵢⱼ
(najprv **riadok**, potom **stĺpec**).

A = [[a₁₁ a₁₂ a₁₃; a₂₁ a₂₂ a₂₃]] (2 × 3)

- dve matice sa **rovnajú**, ak majú rovnaký rozmer a rovnaké všetky prvky,
- matica je **štvorcová**, ak m = n; prvky a₁₁, a₂₂, …, aₙₙ tvoria **hlavnú diagonálu**,
- **nulová matica** 0 má všetky prvky 0, **jednotková (identická)** Iₙ má na diagonále 1, inde 0.

::: quiz
Matica A má rozmer 3 × 4. Koľko má prvkov a ktorý prvok **neexistuje**?
- [ ] 7 prvkov, neexistuje a₃₄
- [x] 12 prvkov, neexistuje a₄₃
- [ ] 12 prvkov, neexistuje a₃₄
> 3 riadky × 4 stĺpce = 12 prvkov. a₄₃ by bol 4. riadok — ten matica nemá.
:::

## Špeciálne štvorcové matice

| typ | podmienka | príklad |
|---|---|---|
| diagonálna | aᵢⱼ = 0 pre i ≠ j | [[2 0; 0 −1]] |
| horná trojuholníková | aᵢⱼ = 0 pre i > j (pod diagonálou nuly) | [[1 1 1; 0 1 1; 0 0 1]] |
| dolná trojuholníková | aᵢⱼ = 0 pre i < j (nad diagonálou nuly) | [[0 0 0; 1 0 0; 1 1 0]] |
| symetrická | Aᵀ = A, t.j. aᵢⱼ = aⱼᵢ | [[1 5; 5 3]] |
| skoseno-symetrická | Aᵀ = −A, t.j. aᵢⱼ = −aⱼᵢ, na diagonále 0 | [[0 2; −2 0]] |

Násobenie diagonálnou maticou je jednoduché: DA vynásobí **riadky** A prvkami diagonály, AD jej **stĺpce**, a Dᵏ umocní prvky diagonály.

Súčin dolných (horných) trojuholníkových matíc je dolný (horný) trojuholníkový; trojuholníková matica je invertibilná práve vtedy, keď má na diagonále nenulové prvky; súčin symetrických matíc je symetrický práve vtedy, keď komutujú; AAᵀ a AᵀA sú vždy symetrické.

> Diagonálna matica je **zároveň** horná aj dolná trojuholníková a je symetrická. Nulová štvorcová matica
> je jediná, ktorá je symetrická aj skoseno-symetrická. Nečtvorcová matica nemá žiadny z týchto typov.

::: quiz
Je matica [[0 0 6; 0 −6 0; −6 0 0]] skoseno-symetrická?
- [ ] áno, lebo a₁₃ = −a₃₁
- [x] nie, lebo na diagonále je −6 ≠ 0
- [ ] áno, lebo je štvorcová
> Skoseno-symetrická matica musí mať aᵢᵢ = −aᵢᵢ, teda nuly na diagonále. Prvok a₂₂ = −6 to porušuje.
:::

## Sčítanie a násobenie skalárom

- A+B — sčítame prvky na rovnakých pozíciách. **Iba pre matice rovnakého rozmeru.**
- kA — každý prvok vynásobíme číslom k. Rozdiel: A−B = A+(−1)B.
- **lineárna kombinácia**: 2A − 3B + C — najprv násobky, potom súčty.

2[[1 −2; 3 0]] − [[4 1; −1 5]] = [[−2 −5; 7 −5]]

Vlastnosti: A+B = B+A, (A+B)+C = A+(B+C),
k(A+B) = kA+kB, A−A = 0.

## Transponovaná matica

Aᵀ vznikne výmenou riadkov a stĺpcov: (Aᵀ)ᵢⱼ = aⱼᵢ. Matica m × n sa zmení na n × m.

[[2 0 −1; 5 3 4]]ᵀ = [[2 5; 0 3; −1 4]]

| vlastnosť | |
|---|---|
| (Aᵀ)ᵀ = A | dvakrát transponovať = nič nezmeniť |
| (A+B)ᵀ = Aᵀ+Bᵀ | |
| (kA)ᵀ = kAᵀ | |
| (AB)ᵀ = BᵀAᵀ | **poradie sa otočí!** |

::: quiz
C má rozmer 2 × 2 a F rozmer 3 × 2. Dá sa vypočítať 2Cᵀ − 3F?
- [ ] áno, výsledok je 3 × 2
- [ ] áno, výsledok je 2 × 2
- [x] nie, Cᵀ je 2 × 2 a F je 3 × 2
> Transpozícia štvorcovej matice nezmení rozmer. Odčítať sa dajú len matice rovnakého rozmeru.
:::

## Stopa matice

**Stopa** štvorcovej matice je súčet prvkov hlavnej diagonály: tr(A) = a₁₁ + a₂₂ + … + aₙₙ.
Pre nečtvorcovú maticu stopa **nie je definovaná**.

- tr(A+B) = trA + trB, tr(kA) = ktrA,
- tr(Aᵀ) = trA (diagonála sa transpozíciou nemení),
- tr(AB) = tr(BA), aj keď AB ≠ BA.

> Trik: pri tr(DEᵀ) netreba počítať celý súčin — stačia diagonálne prvky:
> (DEᵀ)ᵢᵢ = skalárny súčin i-teho riadku D a i-teho riadku E.

## Násobenie matíc

Súčin AB existuje, iba ak **počet stĺpcov A = počet riadkov B**:

A (m × n) B (n × p) = C (m × p), cᵢⱼ = aᵢ₁b₁ⱼ + aᵢ₂b₂ⱼ + … + aᵢₙbₙⱼ

Prvok cᵢⱼ = skalárny súčin **i-teho riadku A** a **j-teho stĺpca B**.

[[1 2; 3 4]][[0 1; −1 2]] =
[[1·0+2·(−1) 1·1+2·2; 3·0+4·(−1) 3·1+4·2]] =
[[−2 5; −4 11]]

**Jeden riadok alebo stĺpec súčinu** — netreba počítať celú maticu:

- i-ty riadok AB = (i-ty riadok A) · B,
- j-ty stĺpec AB = A · (j-ty stĺpec B).

**Súčin ako lineárna kombinácia:** Ax je lineárna kombinácia stĺpcov A s koeficientmi zo x:

[[1 2; 3 4]][[5; 6]] = 5[[1; 3]] + 6[[2; 4]]

Preto je j-ty stĺpec AB lineárnou kombináciou stĺpcov A. Celý systém rovníc sa dá zapísať jednou maticovou rovnicou Ax = b.

**Mocnina** Aᵏ = AA⋯A existuje len pre **štvorcovú** maticu; A⁰ = I.
Súčin riadkového vektora 1 × n a stĺpcového n × 1 je matica 1 × 1 (číslo), v opačnom poradí n × n.

::: quiz
R je 1 × 3 a J je 3 × 1. Aké rozmery majú RJ a JR?
- [ ] obe 1 × 1
- [x] RJ je 1 × 1, JR je 3 × 3
- [ ] JR sa nedá vypočítať
> (1 × 3)(3 × 1) = 1 × 1 a (3 × 1)(1 × 3) = 3 × 3 — vnútorné čísla sa rovnajú v oboch prípadoch.
:::

## Vlastnosti násobenia

| platí ✓ | neplatí ✗ (vo všeobecnosti) |
|---|---|
| (AB)C = A(BC) — asociatívnosť | AB = BA — komutatívnosť |
| A(B+C) = AB+AC — ľavý distributívny zákon | AB = AC ⇒ B = C — krátenie |
| (B+C)A = BA+CA — pravý distributívny zákon | AB = 0 ⇒ A=0 alebo B=0 |
| k(AB) = (kA)B = A(kB) | (A+B)² = A²+2AB+B² |
| AI = IA = A, (AB)ᵀ = BᵀAᵀ | (AB)ᵀ = AᵀBᵀ |

Tabuľka zhŕňa pravidlá aritmetiky matíc, nulovej matice a transpozície. Nulová matica sa správa inak než číslo 0: z AB = 0 nevyplýva, že niektorá matica je nulová.

Matice sú **komutatívne**, ak AB = BA (napr. každá matica s I, s 0 alebo so sebou samou).
Ak AB a BA majú rôzny rozmer, rovnať sa nemôžu.

::: quiz
Ktorá rovnosť platí pre všetky matice vhodných rozmerov?
- [ ] L(ML) = L²M
- [x] E(FK) = (EF)K
- [ ] (AK)ᵀ = AᵀKᵀ
> Asociatívnosť platí vždy. L(ML) = LML, čo sa rovná L²M len ak L a M komutujú. Transpozícia súčinu otáča poradie.
:::

::: quiz
A = [[0 1; 0 0]]. Čomu sa rovná A²?
- [ ] A
- [x] nulovej matici, hoci A ≠ 0
- [ ] I
> A² = [[0·0+1·0 0·1+1·0; 0 0]] = 0. Súčin nenulových matíc môže byť nulový.
:::

::: trainer nasobenie
