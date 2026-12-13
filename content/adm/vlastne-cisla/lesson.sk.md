## Vlastné čísla a vlastné vektory

Nenulový vektor x je **vlastný vektor** štvorcovej matice A, ak

Ax = λx

pre nejaké číslo λ — **vlastné číslo**. Transformácia smer x nemení, len ho natiahne/skráti
(alebo obráti pri λ < 0). Nulový vektor vlastným vektorom nie je.

**Charakteristický polynóm** a **charakteristická rovnica**:

p(λ) = det(λI − A) = 0

Korene sú vlastné čísla. Pre 2 × 2: p(λ) = λ² − tr(A) λ + detA.
Všeobecne: **súčet** vlastných čísel = trA, **súčin** = detA.

::: quiz
Má matica [[1 2; −2 −1]] reálne vlastné čísla?
- [ ] áno, ± 1
- [x] nie, p(λ) = λ² + 3, vlastné čísla sú ± i√3
- [ ] áno, 0 a 0
> tr = 0, det = −1 + 4 = 3, teda λ² + 3 = 0.
:::

**Vlastný priestor** pre λ = všetky riešenia (λI − A)x = 0 (homogénna sústava).
Jeho **báza** sú nezávislé vlastné vektory, dimenzia = n − hodnosť(λI − A)
(**geometrická násobnosť**). **Algebraická násobnosť** = násobnosť koreňa v p(λ). Platí
1 ≤ geometrická ≤ algebraická.

**Bez počítania:**
- trojuholníková / diagonálna matica: vlastné čísla sú **prvky diagonály**,
- λ = 0 je vlastné číslo ⇔ detA = 0 (A singulárna),
- Aᵏ má vlastné čísla λᵏ, A⁻¹ má 1/(\)lambda, A − sI má λ − s (s tými istými vektormi),
- geometrické transformácie: reflexia {1, −1}, projekcia {1, 0}, dilatácia k {k, k}, rotácia o θ ≠ 0, π v ℝ² nemá reálne vlastné čísla.

::: quiz
Aké vlastné čísla má ortogonálna projekcia na os x v ℝ²?
- [ ] len 1
- [x] 1 (vektory na osi x) a 0 (vektory na osi y)
- [ ] 1 a −1
> Vektor na osi x sa nezmení (λ = 1), vektor na osi y sa zobrazí na nulu (λ = 0).
:::

## Podobnosť matíc

B je **podobná** A, ak B = P⁻¹AP pre nejakú invertibilnú P.
Podobné matice majú rovnaký **determinant, stopu, hodnosť, charakteristický polynóm a vlastné čísla**
(vlastné vektory sa môžu líšiť). Ak sa niektorý invariant líši, matice podobné nie sú. Rovnosť všetkých invariantov
však podobnosť ešte nezaručuje.

::: quiz
detA = −1 a detB = −2. Môžu byť A a B podobné?
- [x] nie, podobné matice majú rovnaký determinant
- [ ] áno, ak majú rovnakú stopu
- [ ] nedá sa rozhodnúť
> det(P⁻¹AP) = detP⁻¹detAdetP = detA.
:::

## Diagonalizácia

A (n × n) je **diagonalizovateľná**, ak je podobná diagonálnej matici:

P⁻¹AP = D = diag(λ₁, …, λₙ)

To platí **práve vtedy**, keď má A n lineárne nezávislých vlastných vektorov — tie tvoria stĺpce P
(v rovnakom poradí ako vlastné čísla v D).

Postup: 1) vlastné čísla, 2) pre každé λ báza vlastného priestoru, 3) ak je spolu n vektorov →
P, inak diagonalizovateľná **nie je**. Stačí: **n rôznych vlastných čísel ⇒ diagonalizovateľná**. Všeobecne je A diagonalizovateľná práve vtedy, keď sa pre každé vlastné číslo rovná geometrická a algebraická násobnosť.

::: quiz
A = [[5 0 0; 1 5 0; 0 1 5]] má vlastné číslo 5 s algebraickou násobnosťou 3. Hodnosť 5I − A je 2. Je A diagonalizovateľná?
- [ ] áno, je trojuholníková
- [x] nie, vlastný priestor má dimenziu 3 − 2 = 1 < 3
- [ ] áno, má len jedno vlastné číslo
> Potrebovali by sme 3 nezávislé vlastné vektory, máme len 1.
:::

::: trainer vlastne-cisla

## Mocniny matice

Ak A = PDP⁻¹, potom

Aᵏ = PDᵏP⁻¹, Dᵏ = diag(λ₁ᵏ, …, λₙᵏ),

lebo P⁻¹P sa medzi činiteľmi vykráti. Funguje aj pre záporné k (ak λᵢ ≠ 0).
Ak A² = I (vlastné čísla ±1), tak párne mocniny sú I a nepárne A.

::: quiz
Vlastné čísla A sú 1, −1, −1 a A je diagonalizovateľná. Čomu sa rovná A¹⁰⁰?
- [ ] A
- [x] I
- [ ] −I
> D¹⁰⁰ = diag(1, 1, 1) = I, teda A¹⁰⁰ = PIP⁻¹ = I.
:::

## Vlastné čísla: skratky

Postup je rovnaký: p(λ) = det(λI − A), vlastné čísla, báza pre každé λ, potom P. Na ťažkých zadaniach pomôžu skratky:

- **kontrola:** súčet vlastných čísel = trA, súčin = detA,
- **rovnaké súčty v riadkoch:** ak má každý riadok súčet s, tak (1, 1, …, 1) je vlastný vektor k číslu s,
- **hodnosť 1:** ak A − cI = uwᵀ, vlastné čísla sú c (n−1 krát) a c + wᵀu,
- **mocniny:** Aᵏ = PDᵏP⁻¹; pri N = uwᵀ platí N² = (wᵀu)N.

::: quiz
Každý riadok matice 3 × 3 má súčet 7. Čo vieme bez počítania?
- [x] 7 je vlastné číslo s vektorom (1, 1, 1)
- [ ] detA = 7
- [ ] trA = 7
> A(1,1,1)ᵀ je vektor súčtov riadkov, teda 7·(1,1,1)ᵀ.
:::

## Mocninová metóda

Hľadá **dominantné** vlastné číslo, teda číslo s najväčšou absolútnou hodnotou, bez riešenia charakteristickej rovnice.

Prečo funguje: ak x₀ = c₁v₁ + c₂v₂ + …, potom

Aᵏx₀ = λ₁ᵏ(c₁v₁ + c₂((λ₂)/(λ₁))ᵏv₂ + …)

a členy s |λᵢ / λ₁| < 1 zmiznú. Rýchlosť určuje podiel |λ₂ / λ₁|.

Metóda má dve varianty. Tvrdenia o jej konvergencii hovoria o **symetrickej** matici s kladným dominantným číslom a štarte, ktorý nie je kolmý na príslušný vlastný priestor.

**S euklidovským škálovaním:** x₀ je jednotkový vektor,

xₖ = (Axₖ₋₁)/(‖Axₖ₋₁‖), λ⁽ᵏ⁾ = Axₖ·xₖ

**S maximálnym škálovaním:** max(x) je najväčšia **absolútna hodnota** zložky (bez znamienka), x₀ je ľubovoľný nenulový vektor,

xₖ = (Axₖ₋₁)/(max(Axₖ₋₁)), λ⁽ᵏ⁾ = (Axₖ·xₖ)/(xₖ·xₖ)

Výraz (Ax·x)/(x·x) je **Rayleighov podiel**. Nezávisí od násobku vektora, preto obe varianty dávajú rovnaké odhady λ⁽ᵏ⁾, ak štartujú z rovnakého smeru. Prvá vedie k jednotkovému vlastnému vektoru, druhá k vektoru s najväčšou zložkou 1.

A = [[4 1; 1 4]], x₀ = [[1; 0]]: Ax₀ = [[4; 1]], x₁ = [[1; 1/4]], Ax₁ = [[17/4; 2]], x₂ = [[1; 8/17]]

**Kedy metóda zlyhá:** dve čísla s rovnakou absolútnou hodnotou (1 a −1), komplexná dvojica, alebo x₀ bez zložky v smere v₁. Pri zápornom dominantnom čísle vektor v každom kroku mení znamienko, ale λ⁽ᵏ⁾ konverguje správne.

::: quiz
Vlastné čísla sú 6, −3, 1. Približne koľkokrát sa zmenší chyba v jednej iterácii?
- [x] 2-krát
- [ ] 6-krát
- [ ] 3-krát
> |λ₂/λ₁| = 3/6 = 1/2. Druhé najväčšie číslo v absolútnej hodnote je −3.
:::
