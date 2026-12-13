Na skúške: **3D transformácie bez rotácie** (zrkadlenie, škálovanie, posun, projekcia) v homogénnych súradniciach.

## Maticová (lineárna) transformácia

Matica A rozmeru m × n definuje zobrazenie T_A:ℝⁿ → ℝ^(m),
T_A(x) = Ax. Ak m = n, hovoríme o **operátore** na ℝⁿ.
Je **lineárna**: platí aditivita T(u+v) = T(u) + T(v) a homogenita T(ku) = kT(u); vždy T(0) = 0. Naopak každá lineárna transformácia z ℝⁿ do ℝ^(m) je maticová.

**Štandardná matica** má v stĺpcoch obrazy bázových vektorov e₁ = (1,0,…), e₂ = (0,1,…), …:

[T] = [ T(e₁) | T(e₂) | ⋯ | T(eₙ) ]

Zo zápisu w₁ = 2x₁ − 3x₂ + x₃, w₂ = −x₁ + 2x₂ − 4x₃ ju prečítame po riadkoch:
[T] = [[2 −3 1; −1 2 −4]] (rozmer: počet výstupov × počet vstupov).

::: quiz
T(x₁, x₂) = (x₂, −x₁, x₁ + 3x₂, x₁ − x₂). Aký rozmer má štandardná matica?
- [ ] 2 × 4
- [x] 4 × 2
- [ ] 4 × 4
> 4 výstupné súradnice (riadky), 2 vstupné (stĺpce): T:ℝ² → ℝ⁴.
:::

## Reflexie a projekcie

| operátor v ℝ² | matica | obraz (x, y) |
|---|---|---|
| reflexia podľa osi x | [[1 0; 0 −1]] | (x, −y) |
| reflexia podľa osi y | [[−1 0; 0 1]] | (−x, y) |
| reflexia podľa y = x | [[0 1; 1 0]] | (y, x) |
| projekcia na os x | [[1 0; 0 0]] | (x, 0) |
| projekcia na os y | [[0 0; 0 1]] | (0, y) |

**Priamka cez počiatok s uhlom θ od kladnej osi x:** projekcia P_θ a reflexia H_θ = 2P_θ − I:

P_θ = [[cos²θ sinθcosθ; sinθcosθ sin²θ]], H_θ = [[cos2θ sin2θ; sin2θ −cos2θ]]

V ℝ³: reflexia podľa roviny xy mení znamienko z (diag(1,1,−1)), podľa xz mení y,
podľa yz mení x. Projekcia na rovinu xy vynuluje z (diag(1,1,0)) atď.

::: quiz
Obraz vektora (1, −2, 4) pri ortogonálnej projekcii na rovinu xz je
- [ ] (1, −2, 0)
- [x] (1, 0, 4)
- [ ] (0, −2, 4)
> Na rovine xz ostávajú súradnice x a z, kolmá zložka y sa vynuluje.
:::

## Rotácie

V ℝ² o uhol θ okolo počiatku (kladný uhol = **proti** smeru hodinových ručičiek):

R_θ = [[cosθ −sinθ; sinθ cosθ]]

| θ | 30° | 45° | 60° | 90° |
|---|---|---|---|---|
| cosθ | (√3)/2 | (√2)/2 | 1/2 | 0 |
| sinθ | 1/2 | (√2)/2 | (√3)/2 | 1 |

V ℝ³ určuje znamienko uhla **pravidlo pravej ruky**. Okolo súradnicových osí (kladný uhol: proti smeru hodinových ručičiek pri pohľade **z kladnej
poloosi do počiatku**; „v smere hodinových ručičiek“ = uhol −θ):

Rₓ = [[1 0 0; 0 cosθ −sinθ; 0 sinθ cosθ]], R_y = [[cosθ 0 sinθ; 0 1 0; −sinθ 0 cosθ]], R_z = [[cosθ −sinθ 0; sinθ cosθ 0; 0 0 1]]

> Pozor na R_y: znamienko −sinθ je v **dolnom** riadku (cyklické poradie z → x).
> Súradnica pozdĺž osi rotácie sa nemení.

::: quiz
Rotácia okolo osi z o 90° (proti smeru) zobrazí (2, −3, 1) na
- [x] (3, 2, 1)
- [ ] (−3, −2, 1)
- [ ] (2, 1, −3)
> x' = 0·2 − 1·(−3) = 3, y' = 1·2 + 0 = 2, z' = 1.
:::

## Dilatácie, kontrakcie, kompresie

- **kontrakcia** (0 ≤ k < 1) / **dilatácia** (k > 1): x ↦ kx, matica kI,
- **kompresia** (0 ≤ k < 1) / **expanzia** (k > 1) v smere jednej osi: násobí sa len jedna súradnica, napr. v smere osi x [[k 0; 0 1]], v smere y [[1 0; 0 k]],
- **sklz (shear)** v smere osi x: [[1 k; 0 1]], (x, y) ↦ (x + ky, y); v smere osi y: [[1 0; k 1]], (x, y) ↦ (x, y + kx).

Tieto operátory sa porovnávajú podľa ich **účinku na jednotkový štvorec** s vrcholmi (0,0), (1,0), (1,1), (0,1): obrazy e₁ a e₂ sú stĺpce matice, preto zo štvorca prečítame maticu aj naopak.

## Posun

Posun patrí do počítačovej grafiky: **posun (translácia)** o vektor t = (a, b) pripočíta ku každému bodu ten istý vektor. Súradnice n bodov zapíšeme do stĺpcov matice P a posun je **sčítanie matíc** P' = P + T, kde každý stĺpec T je t:

T(x) = x + t, x' = x + a, y' = y + b

Posun **nie je lineárny**: pre t ≠ 0 je T(0) = t ≠ 0, preto ho nemožno zapísať maticou 2 × 2.
Aby sa dal zapísať násobením matíc, použijeme **homogénne súradnice**: bod (x, y) zapíšeme ako (x, y, 1) a posun je súčin s maticou 3 × 3:

[[x'; y'; 1]] = [[1 0 a; 0 1 b; 0 0 1]][[x; y; 1]] = [[x+a; y+b; 1]]

Napríklad posun o (3, −1) zobrazí bod (2, 5) na (5, 4).

- spätný posun: T(a, b)⁻¹ = T(−a, −b),
- dva posuny sa sčítajú a komutujú: T(a, b) T(c, d) = T(a + c, b + d),
- posun a rotácia vo všeobecnosti nekomutujú, záleží na poradí,
- v ℝ³ je to rovnaké s maticou 4 × 4: x' = x + a, y' = y + b, z' = z + c.

::: quiz
Bod (1, 2) sa posunie o (4, −3) a výsledok ešte o (−1, 1). Kde skončí?
- [x] (4, 0)
- [ ] (5, −1)
- [ ] (3, 0)
> Posuny sa sčítajú: celkový posun je (3, −2) a (1, 2) + (3, −2) = (4, 0).
:::

## Skladanie a komutatívnosť

Ak sa najprv vykoná T₁ a potom T₂, je to T₂ ∘ T₁ a

[T₂ ∘ T₁] = [T₂] [T₁]

— matica **neskoršej** transformácie stojí **vľavo**. Skladanie vo všeobecnosti **nie je komutatívne**
(rovnako ako násobenie matíc): napr. reflexia podľa y = x a projekcia na os x nekomutujú. Komutujú napr.
dve rotácie v rovine, ľubovoľný operátor s kI, projekcie na osi x a y (súčin je nulový).

Platí T_B ∘ T_A = T_(BA). Dve rotácie v rovine komutujú a sčítajú sa uhly: R_(θ_2)R_(θ_1) = R_(θ_1 + θ_2). Zloženie dvoch reflexií je rotácia: H_(θ_2)H_(θ_1) = R_(2(θ_2 − θ_1)).

::: quiz
Najprv rotácia o 15°, potom o 105° a nakoniec o 60° v smere hodinových ručičiek. Výsledok je
- [x] rotácia o 60° proti smeru hodinových ručičiek
- [ ] rotácia o 180°
- [ ] rotácia o −60°
> 15° + 105° − 60° = 60°.
:::

## Jadro, obor hodnôt a inverzný operátor

- **jadro** ker(T_A) sú vektory, ktoré sa zobrazia na 0 (nulový priestor A),
- **obor hodnôt** R(T_A) sú všetky obrazy (stĺpcový priestor A),
- T_A je **prostá (one-to-one)**, ak rôzne vektory majú rôzne obrazy.

Pre štvorcovú A sú ekvivalentné: A je invertibilná, ker(T_A) = 0, obor hodnôt je ℝⁿ, T_A je prostá. Inverzný operátor je T_A⁻¹ = T_(A⁻¹).

::: quiz
Je ortogonálna projekcia invertibilný operátor?
- [ ] áno, inverzia je tá istá projekcia
- [x] nie — rôzne vektory majú rovnaký obraz, det = 0
- [ ] áno, ak je to projekcia na rovinu
> Napr. (1, 5) aj (1, −2) sa premietnu na (1, 0); informácia o y sa stratí.
:::

## Geometria operátorov v rovine

Operátor s invertibilnou maticou zobrazí priamku na priamku, priamku cez počiatok na priamku cez počiatok, rovnobežky na rovnobežky a úsečku na úsečku.

Každá elementárna matica 2 × 2 je sklz, reflexia podľa y = x, kompresia alebo expanzia pozdĺž osi, reflexia podľa osi, alebo kompresia či expanzia nasledovaná reflexiou.
Keďže invertibilná matica je súčinom elementárnych matíc, **každý invertibilný operátor v rovine je postupnosťou sklzov, kompresií, expanzií a reflexií**.

Postup: maticu upravíte na I, zapíšete ako súčin elementárnych matíc a každú pomenujete. Matica vpravo sa vykoná prvá.

::: quiz
Čo robí matica [[1 0; 3 1]]?
- [x] sklz v smere osi y s faktorom 3
- [ ] sklz v smere osi x s faktorom 3
- [ ] expanziu v smere osi y
> (x, y) ↦ (x, y + 3x): mení sa len druhá súradnica, úmerne prvej.
:::

## Homogénne súradnice

Rotácia, reflexia a škálovanie sú lineárne: x ↦ Lx. **Posun (posunutie) o (a, b)** je x' = x + a, y' = y + b a lineárny nie je, lebo posúva aj počiatok.
Riešenie: bod (x, y) zapíšeme ako (x, y, 1) a každé zobrazenie x ↦ Lx + t ako maticu 3 × 3:

[[L t; 0 1]], T(a, b) = [[1 0 a; 0 1 b; 0 0 1]], R_θ = [[cosθ −sinθ 0; sinθ cosθ 0; 0 0 1]]

Teraz je posunutie obyčajný súčin matíc, a preto sa dá skladať s ostatnými zobrazeniami. Posun sa dá zapísať aj ako sčítanie P' = P + T.

**Poradie:** najprv T₁, potom T₂, potom T₃ znamená M = M₃M₂M₁. Matica, ktorá sa vykoná **prvá, stojí vpravo**.

::: quiz
Bod sa najprv posunie a potom otočí. Ktorý súčin je správny?
- [ ] TR
- [x] RT
- [ ] je to jedno
> Na vektor pôsobí najprv matica najbližšie k nemu: R(Tx). Posunutie a rotácia vo všeobecnosti nekomutujú.
:::

### Transformácie okolo iného bodu a podľa inej priamky

Vzor je vždy rovnaký: **presuň do počiatku, urob to, vráť späť.**

- rotácia okolo bodu c: T(c) R_θ T(−c),
- škálovanie so stredom v c: T(c) S T(−c),
- reflexia podľa priamky, ktorá neprechádza počiatkom: posuňte ľubovoľný jej bod do počiatku, zrkadlite, posuňte späť.

Reflexia podľa priamky cez počiatok s uhlom θ je H_θ; so smerovým vektorom (a, b):

H = 1/(a² + b²)[[a² −b² 2ab; 2ab b² −a²]]

Pre priamku y = 2x je smer (1, 2) a H = 1/5[[−3 4; 4 3]].

### Čo zložené zobrazenie naozaj robí

Pre izometriu x ↦ Lx + t stačí pozrieť na detL:

| detL | zobrazenie | test |
|---|---|---|
| 1, L = I | posunutie | žiadny pevný bod |
| 1, L ≠ I | rotácia | jediný pevný bod: (I − L)p = t |
| −1 | reflexia | M² = I |
| −1 | kĺzavá reflexia | M² je posunutie o dvojnásobok kĺzavého vektora |

Stred úsečky medzi bodom a jeho obrazom leží pri reflexii aj kĺzavej reflexii **na osi**. Obsah útvaru sa násobí číslom |detL|.

::: quiz
Dve reflexie podľa rovnobežných priamok vo vzdialenosti d dajú
- [ ] rotáciu o 180°
- [x] posunutie o 2d
- [ ] reflexiu
> detL = (−1)(−1) = 1 a lineárna časť je I, takže ide o posunutie.
:::

::: trainer transformacie
