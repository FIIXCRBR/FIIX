/* FIIX: тренажёр Ford–Fulkerson (maximálny tok v sieti).
   Študent zapíše hornú hranicu 0 ≤ |f| ≤ min{c⁺(s), c⁻(t)}, potom cestu za cestou: vrcholy cesty
   (hrana dopredu potrebuje voľnú kapacitu c − f > 0, hrana dozadu tok f > 0), c(p) a nové |f|.
   Sieť sa prekresľuje podľa jeho vlastných ciest; uznáva sa každá zväčšujúca cesta, nielen najkratšia.
   Na konci: už niet cesty, maximálny tok a rez s kapacitou |f|. */
(function () {
  "use strict";
  const { T, h, rng, newSeed, shell, select, feedback } = window.FT;

  // ---------- siete ----------
  // vzory z materiálu (s. 4–5); pozície v mriežke 0..6 × 0..4
  const PRESETS = {
    vzor1: {
      pos: { s: [0, 2], a: [2, 0.6], b: [2.2, 2.2], c: [2.2, 3.6], d: [4, 0.6], e: [4.2, 3.4], t: [6, 2] },
      edges: "sa26 sb37 sc17 ab10 cb20 ad20 bd35 be15 ce15 de10 dt48 et30",
    },
    vzor2: {
      pos: { s: [0, 2], a: [2, 0.6], d: [2, 3.2], b: [4, 0.8], c: [4, 3.2], t: [6, 2] },
      edges: "sa8 sd3 ab9 db7 dc4 bt2 ct5",
    },
  };
  function parseNet(p) {
    const E = p.edges.split(" ").map((x) => ({ u: x[0], v: x[1], c: Number(x.slice(2)) }));
    return { pos: p.pos, V: Object.keys(p.pos), E };
  }

  /** big: väčšia sieť (3–4 vrcholy v každej vrstve, kapacity do 30, viac zväčšujúcich ciest). */
  function generate(rnd, big = false) {
    const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    for (let tries = 0; tries < (big ? 2000 : 400); tries++) {
      const n1 = big ? int(3, 4) : int(2, 3), n2 = big ? int(3, 4) : int(2, 3);
      const L1 = (big ? "abcd" : "abc").slice(0, n1).split(""), L2 = (big ? "efgh" : "def").slice(0, n2).split("");
      const pos = { s: [0, 2], t: [6, 2] };
      const ys = (n) => (n === 2 ? [0.7, 3.3] : n === 3 ? [0.4, 2, 3.6] : [0, 1.33, 2.67, 4]);
      const cap = big ? (lo, hi) => int(lo + 3, Math.round(hi * 1.7)) : int;
      L1.forEach((v, i) => (pos[v] = [2, ys(n1)[i]]));
      L2.forEach((v, i) => (pos[v] = [4, ys(n2)[i]]));
      const E = [], has = new Set();
      const add = (u, v, c) => { if (has.has(u + v) || has.has(v + u)) return; has.add(u + v); E.push({ u, v, c }); };
      L1.forEach((v) => add("s", v, cap(4, 18)));
      L2.forEach((v) => add(v, "t", cap(4, 18)));
      L1.forEach((u, i) => L2.forEach((v, j) => { if (Math.abs(i - j) <= 1 && rnd() < 0.75) add(u, v, cap(2, 15)); }));
      // zvislé hrany v rámci vrstvy: dávajú príležitosť na spätné hrany
      for (const L of [L1, L2]) for (let i = 0; i + 1 < L.length; i++) if (rnd() < 0.6) rnd() < 0.5 ? add(L[i], L[i + 1], cap(2, 10)) : add(L[i + 1], L[i], cap(2, 10));
      const net = { pos, V: Object.keys(pos), E };
      if (L1.some((v) => !E.some((e) => e.u === v && e.v !== "s")) || L2.some((v) => !E.some((e) => e.v === v && e.u !== "t"))) continue;
      const sol = solve(net);
      if (big ? sol.paths.length < 5 || sol.paths.length > 9 || sol.value < 20 : sol.paths.length < 3 || sol.paths.length > 6 || sol.value < 6) continue;
      return net;
    }
    return parseNet(PRESETS.vzor2);
  }

  // ---------- tok ----------
  const zero = (net) => net.E.map(() => 0);
  const value = (net, f) => net.E.reduce((s, e, i) => s + (e.u === "s" ? f[i] : 0) - (e.v === "s" ? f[i] : 0), 0);
  const bound = (net) => Math.min(net.E.filter((e) => e.u === "s").reduce((s, e) => s + e.c, 0), net.E.filter((e) => e.v === "t").reduce((s, e) => s + e.c, 0));

  /** Kroky cesty: pre každý pár (x, y) hrana dopredu alebo dozadu so zvyškovou kapacitou. */
  function residualSteps(net, f, x, y) {
    const out = [];
    net.E.forEach((e, i) => {
      if (e.u === x && e.v === y && e.c - f[i] > 0) out.push({ i, dir: 1, r: e.c - f[i] });
      if (e.v === x && e.u === y && f[i] > 0) out.push({ i, dir: -1, r: f[i] });
    });
    return out;
  }

  /** Overí cestu (pole vrcholov) v toku f. */
  function checkPath(net, f, vs) {
    if (vs.length < 2 || vs[0] !== "s" || vs[vs.length - 1] !== "t") return { error: "ends" };
    if (new Set(vs).size !== vs.length) return { error: "repeat" };
    const steps = [];
    for (let k = 0; k + 1 < vs.length; k++) {
      const x = vs[k], y = vs[k + 1];
      if (!net.V.includes(x) || !net.V.includes(y)) return { error: "vertex", x: net.V.includes(x) ? y : x };
      const adj = net.E.some((e) => (e.u === x && e.v === y) || (e.u === y && e.v === x));
      if (!adj) return { error: "edge", x, y };
      const st = residualSteps(net, f, x, y);
      if (!st.length) return { error: "full", x, y };
      steps.push(st[0]);
    }
    return { steps, cp: Math.min(...steps.map((s) => s.r)) };
  }

  function augment(f, steps, cp) {
    const g = f.slice();
    steps.forEach((s) => (g[s.i] += s.dir * cp));
    return g;
  }

  /** BFS zvyšková sieť: najkratšia zväčšujúca cesta (Edmonds–Karp) alebo null; reach = dosiahnuteľné z s. */
  function bfs(net, f) {
    const prev = { s: null }, q = ["s"];
    while (q.length) {
      const x = q.shift();
      for (const y of net.V.slice().sort()) {
        if (y in prev) continue;
        if (residualSteps(net, f, x, y).length) { prev[y] = x; q.push(y); }
      }
    }
    if (!("t" in prev)) return { path: null, reach: Object.keys(prev) };
    const path = ["t"];
    while (path[0] !== "s") path.unshift(prev[path[0]]);
    return { path, reach: Object.keys(prev) };
  }

  function solve(net) {
    let f = zero(net);
    const paths = [];
    for (let it = 0; it < 50; it++) {
      const { path } = bfs(net, f);
      if (!path) break;
      const r = checkPath(net, f, path);
      f = augment(f, r.steps, r.cp);
      paths.push({ path, steps: r.steps, cp: r.cp, value: value(net, f), f });
    }
    const { reach } = bfs(net, f);
    const cut = net.E.map((e, i) => i).filter((i) => reach.includes(net.E[i].u) && !reach.includes(net.E[i].v));
    return { paths, value: value(net, f), f, reach, cut };
  }

  // ---------- zápis ----------
  const parseVerts = (raw, net) => {
    const s = raw.trim();
    if (!s) return [];
    const parts = /[\s,;\-–>→←<]/.test(s) ? s.split(/[\s,;\-–>→←<]+/).filter(Boolean) : s.split("");
    return parts.map((x) => (net.V.find((v) => v.toLowerCase() === x.toLowerCase()) || x));
  };
  const pathText = (net, vs, steps) => vs.map((v, k) => (k ? (steps[k - 1].dir > 0 ? " → " : " ← ") : "") + v).join("");

  function parseCut(raw, net) {
    const toks = raw.split(/[\s,;]+/).filter(Boolean);
    const idx = [];
    for (const t of toks) {
      const m = t.replace(/[-–→>]/g, "");
      const i = net.E.findIndex((e) => (e.u + e.v).toLowerCase() === m.toLowerCase());
      if (i < 0) return { error: t };
      idx.push(i);
    }
    return { idx: [...new Set(idx)] };
  }
  function separates(net, idx) {
    const seen = new Set(["s"]), q = ["s"];
    while (q.length) { const x = q.shift(); net.E.forEach((e, i) => { if (!idx.includes(i) && e.u === x && !seen.has(e.v)) { seen.add(e.v); q.push(e.v); } }); }
    return !seen.has("t");
  }

  // ---------- kresba ----------
  // Miesto pre popis hrany: skúsi viac bodov pozdĺž hrany a obe strany, vyhne sa iným popisom,
  // vrcholom a čiaram (pri krížiacich sa hranách by stredy popisov padli na seba).
  function placeLabel(segs, i, w, placed, nodes) {
    const [x1, y1, x2, y2] = segs[i], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const hh = 7, hw = w / 2;
    let best = null;
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.25, 0.75]) {
      for (const side of [1, -1]) {
        const x = x1 + (x2 - x1) * t - uy * 10 * side, y = y1 + (y2 - y1) * t + ux * 10 * side;
        let cost = Math.abs(t - 0.5) * 6 + (side < 0 ? 0.5 : 0);
        for (const b of placed) if (Math.abs(b.x - x) < (b.hw + hw) && Math.abs(b.y - y) < 2 * hh + 1) cost += 100;
        for (const [nx, ny] of nodes) if (Math.abs(nx - x) < hw + 12 && Math.abs(ny - y) < hh + 12) cost += 60;
        segs.forEach(([a1, b1, a2, b2], j) => {
          if (j === i) return;
          for (let k = 1; k < 20; k++) {
            const px = a1 + (a2 - a1) * k / 20, py = b1 + (b2 - b1) * k / 20;
            if (Math.abs(px - x) < hw && Math.abs(py - y) < hh) { cost += 8; break; }
          }
        });
        if (!best || cost < best.cost) best = { x, y, hw, cost };
      }
    }
    return best;
  }

  function draw(net, f, hl) {
    const X = (p) => 30 + p[0] * 70, Y = (p) => 22 + p[1] * 52;
    const W = X([6, 0]) + 30, H = Y([0, 4]) + 22;
    const on = new Map((hl || []).map((s) => [s.i, s.dir]));
    let s = `<svg class="tk-svg" viewBox="0 0 ${W} ${H}" role="img"><defs>` +
      `<marker id="tka" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`;
    const segs = net.E.map((e) => [X(net.pos[e.u]), Y(net.pos[e.u]), X(net.pos[e.v]), Y(net.pos[e.v])]);
    const labels = [];
    let texts = "";
    net.E.forEach((e, i) => {
      const [x1, y1, x2, y2] = segs[i], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      const cls = on.has(i) ? (on.get(i) > 0 ? "tk-fw" : "tk-bw") : f[i] === e.c ? "tk-full" : "";
      s += `<line class="tk-e ${cls}" x1="${x1 + ux * 13}" y1="${y1 + uy * 13}" x2="${x2 - ux * 14}" y2="${y2 - uy * 14}" marker-end="url(#tka)"/>`;
      const txt = `${f[i]}/${e.c}`, box = placeLabel(segs, i, txt.length * 7 + 4, labels, net.V.map((v) => [X(net.pos[v]), Y(net.pos[v])]));
      labels.push(box);
      texts += `<text class="tk-l ${cls}" x="${box.x}" y="${box.y + 4}" text-anchor="middle">${txt}</text>`;
    });
    s += texts;
    net.V.forEach((v) => {
      const p = net.pos[v];
      s += `<circle class="tk-n ${v === "s" || v === "t" ? "tk-st" : ""}" cx="${X(p)}" cy="${Y(p)}" r="12"/><text class="tk-nl" x="${X(p)}" y="${Y(p) + 4}" text-anchor="middle">${v}</text>`;
    });
    return s + "</svg>";
  }

  // ---------- UI ----------
  FT.register("toky", (el, opts) => {
    const tips = [];
    for (let i = 1; T(`toky.tip${i}`) !== `toky.tip${i}`; i++) tips.push(T(`toky.tip${i}`));
    const ui = shell(el, { title: T("toky.title"), hint: T("toky.hint"), tips });
    let mode = opts.preset || "gen", net, sol, iters = [];

    ui.settings.append(select(T("toky.net"), [["gen", T("toky.gen")], ["gen2", T("toky.gen2")], ["vzor1", T("toky.vzor1")], ["vzor2", T("toky.vzor2")]], mode, (v) => { mode = v; fresh(); }));

    const fig0 = h("div", { class: "tk-fig" });
    const bIn = h("input", { class: "ft-cell tk-num", inputmode: "numeric", autocomplete: "off", "aria-label": T("toky.bound") });
    const itBox = h("div", { class: "tk-iters" });
    const addBtn = h("button", { type: "button", class: "btn btn-small", text: T("toky.add"), onclick: () => addIter() });
    const rmBtn = h("button", { type: "button", class: "btn btn-small", text: T("toky.remove"), onclick: () => { const it = iters.pop(); if (it) it.box.remove(); redraw(); } });
    const noMore = h("input", { type: "checkbox" });
    const maxIn = h("input", { class: "ft-cell tk-num", inputmode: "numeric", autocomplete: "off", "aria-label": T("toky.max") });
    const cutIn = h("input", { class: "ft-cell tk-cut", autocomplete: "off", placeholder: T("toky.cut_ph"), "aria-label": T("toky.cut") });
    ui.body.append(
      h("p", { class: "ft-task", html: T("toky.task") }), fig0,
      h("p", { class: "ft-sec", text: T("toky.s1") }),
      h("label", { class: "ft-row" }, h("span", { html: T("toky.bound_label") }), bIn),
      h("p", { class: "ft-sec", text: T("toky.s2") }),
      h("p", { class: "muted ft-small", html: T("toky.s2_help") }),
      itBox, h("div", { class: "ft-row" }, addBtn, rmBtn),
      h("p", { class: "ft-sec", text: T("toky.s3") }),
      h("label", { class: "ft-row" }, noMore, h("span", { text: T("toky.no_more") })),
      h("label", { class: "ft-row" }, h("span", { html: T("toky.max_label") }), maxIn),
      h("label", { class: "ft-row" }, h("span", { html: T("toky.cut_label") }), cutIn));

    function fresh() {
      net = mode === "gen" || mode === "gen2" ? generate(rng(newSeed()).next, mode === "gen2") : parseNet(PRESETS[mode]);
      sol = solve(net);
      fig0.innerHTML = draw(net, zero(net));
      itBox.innerHTML = ""; iters = [];
      [bIn, maxIn, cutIn].forEach((x) => { x.value = ""; x.classList.remove("is-ok", "is-bad"); });
      noMore.checked = false;
      addIter();
      ui.fb.hidden = ui.hint.hidden = ui.sol.hidden = true;
    }

    function addIter() {
      const k = iters.length + 1;
      const pIn = h("input", { class: "ft-cell tk-path", autocomplete: "off", spellcheck: "false", placeholder: "s a d t", "aria-label": `${k}. p` });
      const cIn = h("input", { class: "ft-cell tk-num", inputmode: "numeric", autocomplete: "off", "aria-label": `${k}. c(p)` });
      const fIn = h("input", { class: "ft-cell tk-num", inputmode: "numeric", autocomplete: "off", "aria-label": `${k}. |f|` });
      const shown = h("span", { class: "tk-shown muted" }), mark = h("span", { class: "ft-badge" }), fig = h("div", { class: "tk-fig tk-fig-sm" });
      pIn.addEventListener("input", redraw);
      const box = h("div", { class: "tk-iter" },
        h("div", { class: "ft-row" }, h("b", { text: `${k}.` }), h("span", { text: "p:" }), pIn, h("span", { text: "c(p) =" }), cIn, h("span", { text: "|f| =" }), fIn, mark),
        shown, fig);
      itBox.append(box);
      iters.push({ box, pIn, cIn, fIn, shown, mark, fig });
      redraw();
      pIn.focus();
    }

    /** Prehrá cesty študenta; prekreslí siete a vráti stav po každej ceste. */
    function replay() {
      let f = zero(net);
      const out = [];
      for (const it of iters) {
        const vs = parseVerts(it.pIn.value, net);
        const r = vs.length ? checkPath(net, f, vs) : { error: "empty" };
        const before = f;
        if (!r.error) f = augment(f, r.steps, r.cp);
        out.push({ it, vs, r, before, after: f, value: value(net, f) });
        if (r.error) break; // ďalšie cesty bez platného toku nemajú zmysel
      }
      return { out, f };
    }

    function redraw() {
      const { out } = replay();
      iters.forEach((it, k) => {
        const o = out[k];
        if (o && !o.r.error) { it.shown.textContent = pathText(net, o.vs, o.r.steps); it.fig.innerHTML = draw(net, o.after, o.r.steps); }
        else { it.shown.textContent = ""; it.fig.innerHTML = ""; }
      });
    }

    function evaluate(mark) {
      const msgs = [];
      let first = null;
      const set = (inp, ok) => { if (mark) inp.classList.add(ok ? "is-ok" : "is-bad"); };
      if (!bIn.value.trim()) { msgs.push(T("toky.bound_empty")); first = first || { kind: "bound" }; }
      else { const ok = Number(bIn.value) === bound(net); set(bIn, ok); if (!ok) { msgs.push(T("toky.bound_bad")); first = first || { kind: "bound" }; } }
      ui.part(T("toky.s1"), !msgs.length);
      const m2 = msgs.length;
      const { out, f } = replay();
      let prevVal = 0, broken = false;
      out.forEach((o, k) => {
        const it = o.it, n = k + 1;
        if (o.r.error) {
          broken = true;
          if (mark) { it.pIn.classList.add("is-bad"); it.mark.textContent = "✗"; it.mark.className = "ft-badge is-bad"; }
          msgs.push(T("toky.err_" + o.r.error, { k: n, x: o.r.x || "", y: o.r.y || "" }));
          first = first || { kind: "path", k, f: o.before };
          return;
        }
        set(it.pIn, true);
        const okC = Number(it.cIn.value) === o.r.cp && it.cIn.value.trim() !== "";
        const okF = Number(it.fIn.value) === o.value && it.fIn.value.trim() !== "";
        set(it.cIn, okC); set(it.fIn, okF);
        if (!okC) { msgs.push(T(it.cIn.value.trim() ? "toky.cp_bad" : "toky.cp_empty", { k: n })); first = first || { kind: "cp", k }; }
        if (!okF) { msgs.push(T(it.fIn.value.trim() ? "toky.f_bad" : "toky.f_empty", { k: n })); first = first || { kind: "f", k, prev: prevVal }; }
        if (mark) { it.mark.textContent = okC && okF ? "✓" : "✗"; it.mark.className = "ft-badge " + (okC && okF ? "is-ok" : "is-bad"); }
        prevVal = o.value;
      });
      if (!broken) {
        const more = bfs(net, f).path;
        if (more && !first) { msgs.push(T("toky.more_paths")); first = { kind: "more", f }; }
        if (!more && !noMore.checked) { msgs.push(T("toky.tick_end")); first = first || { kind: "tick" }; }
        if (more && noMore.checked) msgs.push(T("toky.not_end"));
      }
      ui.part(T("toky.s2"), out.length && !broken && msgs.length === m2);
      const m3 = msgs.length;
      if (!maxIn.value.trim()) { msgs.push(T("toky.max_empty")); first = first || { kind: "max" }; }
      else { const ok = Number(maxIn.value) === sol.value; set(maxIn, ok); if (!ok) { msgs.push(T("toky.max_bad")); first = first || { kind: "max" }; } }
      ui.part("max |f|", msgs.length === m3);
      const m4 = msgs.length;
      if (!cutIn.value.trim()) { msgs.push(T("toky.cut_empty")); first = first || { kind: "cut" }; }
      else {
        const c = parseCut(cutIn.value, net);
        let ok = false;
        if (c.error) msgs.push(T("toky.cut_syntax", { e: c.error }));
        else if (!separates(net, c.idx)) msgs.push(T("toky.cut_sep"));
        else {
          const cap = c.idx.reduce((s, i) => s + net.E[i].c, 0);
          ok = cap === sol.value;
          if (!ok) msgs.push(T("toky.cut_cap", { cap }));
        }
        set(cutIn, ok);
        if (!ok) first = first || { kind: "cut" };
      }
      ui.part(T("toky.cut"), msgs.length === m4);
      return { msgs, first };
    }

    function hintText(f) {
      if (!f) return T("toky.goal_done");
      switch (f.kind) {
        case "bound": return T("toky.goal_bound");
        case "path": case "more": {
          const p = bfs(net, f.f).path;
          return p ? T("toky.goal_path", { x: p[1] }) : T("toky.goal_nopath");
        }
        case "cp": return T("toky.goal_cp");
        case "f": return T("toky.goal_f");
        case "tick": return T("toky.goal_tick");
        case "max": return T("toky.goal_max");
        case "cut": return T("toky.goal_cut");
      }
      return T("toky.goal_done");
    }

    function showSolution() {
      while (iters.length < sol.paths.length) addIter();
      while (iters.length > sol.paths.length) iters.pop().box.remove();
      sol.paths.forEach((p, k) => { iters[k].pIn.value = p.path.join(" "); iters[k].cIn.value = p.cp; iters[k].fIn.value = p.value; });
      bIn.value = bound(net); noMore.checked = true; maxIn.value = sol.value;
      cutIn.value = sol.cut.map((i) => net.E[i].u + net.E[i].v).join(", ");
      redraw();
      const outC = (v) => net.E.reduce((s, e, i) => s + (e.u === v ? sol.f[i] : 0), 0), inC = (v) => net.E.reduce((s, e, i) => s + (e.v === v ? sol.f[i] : 0), 0);
      ui.sol.innerHTML = "";
      ui.sol.append(
        h("p", { class: "ft-sec", text: T("common.solution") }),
        h("p", { html: T("toky.sol_bound", { out: net.E.filter((e) => e.u === "s").map((e) => e.c).join(" + "), in: net.E.filter((e) => e.v === "t").map((e) => e.c).join(" + "), b: bound(net) }) }),
        h("ol", {}, sol.paths.map((p) => h("li", { html: `p: ${pathText(net, p.path, p.steps)}, c(p) = min{${p.steps.map((s) => s.r).join(", ")}} = <b>${p.cp}</b>, |f| = <b>${p.value}</b>` }))),
        h("p", { html: T("toky.sol_verify") }),
        h("p", { class: "tk-ver", text: net.V.filter((v) => v !== "s" && v !== "t").map((v) => `${v}: ${inC(v)} = ${outC(v)}`).join("   ·   ") }),
        h("p", { html: T("toky.sol_cut", { S: sol.reach.join(", "), cut: sol.cut.map((i) => `${net.E[i].u}${net.E[i].v} (${net.E[i].c})`).join(" + "), v: sol.value }) }),
        h("div", { class: "tk-fig", html: draw(net, sol.f, []) }));
      ui.sol.hidden = false;
    }

    const clear = () => el.querySelectorAll(".is-ok, .is-bad").forEach((x) => { if (!x.classList.contains("ft-fb")) x.classList.remove("is-ok", "is-bad"); });
    ui.btn(T("common.check"), () => { clear(); const { msgs } = evaluate(true); feedback(ui.fb, !msgs.length, msgs); }, true);
    ui.btn(T("common.hint"), () => { const { first } = evaluate(false); ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${hintText(first)}</p>`; ui.hint.hidden = false; });
    ui.btn(T("common.solution"), () => { showSolution(); clear(); const { msgs } = evaluate(true); feedback(ui.fb, !msgs.length, msgs); });
    ui.btn(T("common.new"), () => fresh());
    fresh();
  });

  window.FT.toky = { solve, checkPath, parseNet, PRESETS, generate, bound, draw };
})();
