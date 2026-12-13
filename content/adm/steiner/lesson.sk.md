Na skúške ako bonus: **Fermatov bod**.

## Najkratšia sieť

**Úloha:** spojiť body (mestá, domy) sieťou čo najkratšej dĺžky. Ak smieme používať len zadané body, riešením je **minimálna kostra** ([Stromy a minimálna kostra](/adm/kostra/)). Ak smieme pridať **nové body** (križovatky), sieť býva ešte kratšia. Takú sieť voláme **Steinerova sieť** (Steinerov strom), nové body sú **Steinerove body**.

Vzdialenosť bodov [x₁; y₁] a [x₂; y₂] je √((x₂ − x₁)² + (y₂ − y₁)²); kostru hľadáme Kruskalom nad všetkými dvojicami bodov.

## Fermatov bod

**Fermatov bod** trojuholníka ABC je bod F s najmenším súčtom vzdialeností |FA| + |FB| + |FC|.

- Ak má trojuholník **všetky uhly menšie ako 120°**, F leží vnútri a každú stranu z neho vidno pod uhlom 120°: ∠ AFB = ∠ BFC = ∠ CFA = 120°.
- Ak má niektorý uhol **aspoň 120°**, Fermatov bod je **ten vrchol**; nový bod nič neušetrí.

**Torricelliho konštrukcia** (robí sa pravítkom a kružidlom, na písomke farebne):

1. Na strane AB zostrojte **rovnostranný trojuholník smerom von** (na opačnú stranu, než leží C); jeho nový vrchol označte C'.
2. Spojte C' s protiľahlým vrcholom C.
3. To isté zopakujte na druhej strane, napr. AC → vrchol B', spojte ho s B.
4. Priesečník úsečiek CC' a BB' je **Fermatov bod F**.

**Dĺžka bez merania.** Úsečka z konštrukcie má presne dĺžku celej siete: |FA| + |FB| + |FC| = |CC'| = |BB'|. Na kontrolu slúži aj vzorec (a, b, c sú strany, S obsah):

L = √((a² + b² + c²)/2 + 2√3 S)

::: quiz
Trojuholník má uhly 30°, 20° a 130°. Aká je najkratšia sieť spájajúca jeho vrcholy?
- [ ] sieť cez bod vnútri, z ktorého vidno strany pod uhlom 120°
- [x] dve kratšie strany, ktoré sa stretajú vo vrchole s uhlom 130°
- [ ] všetky tri strany
> Pri uhle aspoň 120° je Fermatov bod priamo vo vrchole, takže sieť sú dve strany pri ňom.
:::

## Steinerova sieť: 1. iterácia

Postup (na písomke stačí **jedna iterácia**):

1. Nájdite **minimálnu kostru** zadaných bodov a jej dĺžku.
2. Hľadajte vrchol, v ktorom sa stretajú **dve hrany kostry s uhlom menším ako 120°** (aj ostatné dva uhly vzniknutého trojuholníka musia byť menšie ako 120°).
3. V tomto trojuholníku zostrojte Fermatov bod F.
4. Obe hrany nahraďte tromi hranami do F. Nová dĺžka = kostra − (dve staré hrany) + |CC'|.
5. Ak sieť skrátila, ponechajte ju; ďalšie iterácie by opakovali kroky 2–4.

Ak sa dá vybrať viac trojuholníkov, vezmite ten s **najväčšou úsporou**.

Príklad: A[1; 1], B[7; 2], C[9; 6], D[3; 6]. Klikajte ▶:

<div class="tgw">
<div class="player" data-steiner='{"A":[1,1],"B":[7,2],"C":[9,6],"D":[3,6]}'></div>
</div>

Kostra má dĺžku 15,51. Uhly pod 120° sú dva: pri B (úspora 0,88) a pri A (úspora 1,17), takže vyberieme A. Sieť po 1. iterácii má 15,51 − 1,17 = 14,35.

::: solution Ako to urobiť na písomke
- Body si nakreslite na štvorčekový papier v mierke 1 cm = 1 jednotka.
- Kostru obtiahnite jednou farbou a ku každej hrane napíšte dĺžku (Pytagoras).
- Pri vybranom vrchole odhadnite uhol (uhlomer alebo kosínusová veta); napíšte, že je menší ako 120°.
- Rovnostranné trojuholníky zostrojte kružidlom: polomer = dĺžka strany, kružnice zo oboch koncov sa pretnú v novom vrchole. Kreslite ich inou farbou, spojnice prerušovane.
- Dĺžku |CC'| odmerajte pravítkom a skontrolujte vzorcom L = √((a²+b²+c²)/2 + 2√3 S).
- Výsledok napíšte vetou: „Kostra má dĺžku …, po 1. iterácii má Steinerova sieť dĺžku …, úspora …“
:::

## Trenažér

::: trainer steiner
