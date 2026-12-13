/* FIIX: монтирование тренажёров теории графов (graphs.js, graphs2.js) по блокам `::: trainer …`.
   Генераторы получают карточку FIIX (заголовок, пояснение, советы из i18n/trainers/graphs.*.yaml).
   Иллюстрации и проигрыватели — это прежние data-атрибуты старого проекта; их заполняет TG.init(). */
(function () {
  "use strict";
  const { T, h } = window.FT;
  const TG = window.TG, TG2 = window.TG2;
  if (!TG || !TG2) return;

  // генераторы: имя -> функция старого проекта, которой отдаётся пустой контейнер
  const GEN = {
    dijkstra: (g) => TG.genDij(g),
    kostra: (g) => TG.genKr(g),
    prehladavanie: (g) => TG.genSearch(g),
    tsp: (g) => TG.genTsp(g),
    hamilton: (g) => TG2.genHam(g),
    "kriticka-cesta": (g) => TG.genCp(g),
    eulerizacia: (g) => TG.genEu(g),
    euler: (g) => TG2.genFH(g),
    steiner: (g) => TG2.genSteiner(g),
    parovanie: (g) => TG2.genMatch(g),
  };

  // проигрыватели и рисунки: имя -> data-атрибут старого проекта (значение собирается из параметров)
  const DEMO = {
    "dijkstra-demo": (o) => ({ "data-dij": `${o.graph || "XG"} ${o.from || "h"} ${o.to || "a"}`, class: "player" }),
    "kostra-demo": (o) => ({ "data-mst": `${o.graph || "XG"} ${o.root || "x"} ${o.alg || "kruskal,prim,boruvka"}` }),
    "steiner-demo": (o) => ({ "data-steiner": o.set || "PXS", class: "player" }),
    augmentacia: () => ({ "data-aug": "1", class: "player" }),
  };

  let pending = false;
  function initOnce() {
    if (pending) return;
    pending = true;
    queueMicrotask(() => { TG.init(); TG2.init(); });
  }

  function card(el, name) {
    el.innerHTML = "";
    el.classList.add("ft", "tgw");
    const tips = [];
    for (let k = 1; k <= 9; k++) {
      const t = T(`graphs.${name}.tip${k}`);
      if (t === `graphs.${name}.tip${k}`) break;
      tips.push(t);
    }
    el.append(h("div", { class: "ft-head" },
      h("p", { class: "ft-kicker", text: T("common.trainer") }),
      h("h3", { class: "ft-title", text: T(`graphs.${name}.title`) }),
      h("p", { class: "ft-hint", html: T(`graphs.${name}.hint`) })));
    if (tips.length) el.append(h("details", { class: "ft-tips" }, h("summary", { text: T("common.tips") }), h("ul", {}, tips.map((t) => h("li", { html: t })))));
    const gen = h("div", { class: "gen" });
    el.append(gen);
    return gen;
  }

  for (const [name, fn] of Object.entries(GEN)) FT.register(name, (el) => fn(card(el, name)));

  for (const [name, attrs] of Object.entries(DEMO)) {
    FT.register(name, (el, o) => {
      el.innerHTML = "";
      el.classList.add("tgw", "ft-demo");
      el.append(h("div", attrs(o)));
      initOnce();
    });
  }

  // рисунки и проигрыватели, вставленные прямо в урок как <div class="tgw">…</div>
  if (document.querySelector(".tgw:not(.trainer)")) initOnce();

  /* Статичный граф: `graf g=k33` (готовые рисунки) или `graf graph=XG hl=a,b` (взвешенный граф из набора). */
  FT.register("graf", (el, o) => {
    el.innerHTML = "";
    el.classList.add("tgw", "ft-figure");
    const box = h("div", { class: "gfig" });
    if (o.g) box.setAttribute("data-g", o.g);
    if (o.graph) box.setAttribute("data-graph", o.graph);
    if (o.hl) box.setAttribute("data-hl", o.hl);
    el.append(box);
    initOnce();
  });

  /* Hotový obrázok alebo príklad zo starého projektu: `obrazok id=euEx1` alebo `obrazok cp=CT`, `obrazok ham=PXH algs=nn,cl mode=demo`. */
  FT.register("obrazok", (el, o) => {
    el.innerHTML = "";
    el.classList.add("tgw", "ft-figure");
    const box = h("div", { class: o.id && /Txt|TT$|Gantt/.test(o.id) ? "" : "gfig" });
    for (const [k, v] of Object.entries(o)) {
      if (k === "id") box.id = v;
      else if (k === "ham") box.setAttribute("data-ham", `${v} ${o.algs || "nn,cl"} ${o.mode || "demo"}`);
      else if (k !== "algs" && k !== "mode") box.setAttribute("data-" + k, v);
    }
    if (box.hasAttribute("data-ham") || box.hasAttribute("data-cp")) box.className = "";
    el.append(box);
    initOnce();
  });
})();
