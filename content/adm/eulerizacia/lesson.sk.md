> Nadväzuje na blok 09: graf je eulerovský práve vtedy, keď je súvislý a všetky stupne sú párne. Tu riešime, čo robiť, keď nepárne vrcholy sú, a trasu cez všetky hrany aj tak potrebujeme.

## Eulerizácia

**Problém:** graf má nepárne vrcholy, takže nie je eulerovský, ale musíme prejsť **všetky hrany** (poštár, odhŕňanie snehu, kontrola vedení). Niektoré hrany preto prejdeme **dvakrát**.

**Eulerizácia** = zdvojíme niektoré **existujúce** hrany tak, aby mali všetky vrcholy **párny** stupeň. Zdvojená hrana znamená, že po tej ulici pôjdeme dvakrát. Cieľ je **minimálny súčet váh** zdvojených hrán.

1. Nájdite nepárne vrcholy (je ich vždy párny počet).
2. Rozdeľte ich do dvojíc.
3. Každú dvojicu spojte **najkratšou cestou** a zdvojte všetky hrany tejto cesty.
4. Vyberte rozdelenie s najmenším súčtom.
5. Dĺžka celej trasy = váha grafu + pridaná váha.

> Nové hrany (nové spojenia) **nepridávame**, zdvojujeme len tie, ktoré v grafe už sú.

**Semieulerizácia** = necháme **presne 2** nepárne vrcholy (tam trasa začne a skončí) a spárujeme len ostatné. Nemusíme sa vrátiť na štart, preto je to zvyčajne lacnejšie. Pri semieulerizácii skúšame aj to, ktorá dvojica nepárnych vrcholov ostane ako koniec trasy.

::: quiz
Čo smieme robiť pri eulerizácii?
- [x] zdvojiť existujúce hrany
- [ ] pridať ľubovoľné nové hrany
- [ ] odstrániť hrany
- [ ] odstrániť vrcholy
> Zdvojená hrana = po tej istej ulici pôjdeme dvakrát. Nové spojenia neexistujú.
:::

## Riešený príklad

<div class="tgw">
<div class="figrow">
<figure><div id="euEx1" style="width:330px;max-width:100%"></div><figcaption>Eulerizácia: b–g–j, c–f–k, h–i, e–m, o–p → <b>+13</b></figcaption></figure>
<figure><div id="euEx2" style="width:330px;max-width:100%"></div><figcaption>Semieulerizácia: o a p ostanú nepárne (štart a cieľ) → <b>+6</b></figcaption></figure>
</div>
</div>

Nepárne vrcholy (10): b, c, e, h, i, j, k, m, o, p. Oranžovou sú zvýraznené nepárne vrcholy, prerušovanou čiarou zdvojené hrany.

> Ľahko vyjde napríklad **+23** (b–c za 10, …) alebo **+21**. Sú to správne eulerizácie, ale **nie najlacnejšie**: napríklad b–g–j stojí 2, kým b–c stojí 10. Minimum je +13.

## Úloha z písomky: poštár

„Ste poštár, bývate v bode j. Navrhnite trasu pochôdzky, optimálnu eulerizáciu a semieulerizáciu. Vysvetlite slovne, čo znamená eulerizácia.“

<div class="tgw">
<div class="figrow">
<figure><div id="pgFig1" style="width:400px;max-width:100%"></div><figcaption>Eulerizácia (červená prerušovaná)</figcaption></figure>
<figure><div id="pgFig2" style="width:400px;max-width:100%"></div><figcaption>Semieulerizácia (modrá prerušovaná)</figcaption></figure>
</div>
<div id="pgTxt"></div>
</div>

::: tip
**Slovne (vzorová odpoveď).** Graf nie je eulerovský, lebo má nepárne vrcholy. Eulerizácia znamená, že niektoré existujúce hrany zdvojíme (ulicu prejdeme dvakrát) tak, aby mali všetky vrcholy párny stupeň. Vtedy existuje uzavretý ťah cez všetky hrany a poštár sa vráti domov. Optimálna eulerizácia má najmenší súčet váh zdvojených hrán. Pri semieulerizácii necháme 2 nepárne vrcholy, trasa v nich začne a skončí.
:::

::: quiz
Súvislý graf má presne 2 nepárne vrcholy. Koľko pridá semieulerizácia?
- [x] 0
- [ ] váhu najkratšej cesty medzi nimi
- [ ] váhu najlacnejšej hrany
> Graf už je semieulerovský: ťah ide z jedného nepárneho vrchola do druhého. Eulerizácia by pridala najkratšiu cestu medzi nimi.
:::

## Trenažér

::: trainer eulerizacia
