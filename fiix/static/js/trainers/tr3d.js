/* FIIX: тренажёр «transformacie»: skladanie transformácií v homogénnych súradniciach (bez rotácie):
   zrkadlenie, škálovanie (dilatácia/kontrakcia, expanzia/kompresia v smere osi), posunutie, projekcia.
   Študent zapíše maticu každej transformácie, celkovú maticu T = Tₙ ⋯ T₁ (kontrola od jeho matíc)
   a obrazy bodov X' = T·X. */
(function () {
  "use strict";
  const { T, F, h, rng, newSeed, shell, select, NUMS, numsOf, numsSelect, feedback, matrixView, matrixInput, numHTML, la, sub } = window.FT;
  const tipsOf = (g) => { const t = []; for (let i = 1; T(`${g}.tip${i}`) !== `${g}.tip${i}`; i++) t.push(T(`${g}.tip${i}`)); return t; };
  const AX = ["x", "y", "z"];

  /** Operácie: {kind, …} → matica (d+1)×(d+1) a text. */
  function opMatrix(op, d) {
    const M = la.I(d + 1);
    if (op.kind === "refl") op.flip.forEach((a) => { M[a][a] = F(-1); });
    else if (op.kind === "proj") M[op.axis][op.axis] = F(0);
    else if (op.kind === "scale") for (let a = 0; a < d; a++) M[a][a] = op.k;
    else if (op.kind === "axis") M[op.axis][op.axis] = op.k;
    else if (op.kind === "move") op.t.forEach((v, a) => { M[a][d] = v; });
    else if (op.kind === "swap") { M[0][0] = F(0); M[1][1] = F(0); M[0][1] = F(1); M[1][0] = F(1); }
    return M;
  }
  function opText(op, d) {
    const k = op.k ? numHTML(op.k) : "";
    switch (op.kind) {
      case "refl": return d === 3 ? T("tr.refl_plane", { p: AX.filter((_, a) => !op.flip.includes(a)).join("") }) : T("tr.refl_axis", { a: AX.find((_, a) => a < 2 && !op.flip.includes(a)) });
      case "swap": return T("tr.refl_diag");
      case "proj": return d === 3 ? T("tr.proj_plane", { p: AX.filter((_, a) => a !== op.axis).join("") }) : T("tr.proj_axis", { a: AX[1 - op.axis] });
      case "scale": return T(op.k.val() > 1 ? "tr.dil" : "tr.kontr", { k });
      case "axis": return T(op.k.val() > 1 ? "tr.exp" : "tr.kompr", { k, a: AX[op.axis] });
      case "move": return T("tr.move", { t: "(" + op.t.map(numHTML).join(", ") + ")" });
    }
    return "";
  }

  function randomOp(R, d, allowMove, tr = [-3, 3]) {
    const kinds = ["refl", "scale", "axis", "proj"];
    if (allowMove) kinds.push("move", "move");
    if (d === 2) kinds.push("swap");
    const kind = R.pick(kinds);
    const kval = () => R.pick([F(2), F(3), F(1, 2), F(1, 3)]);
    if (kind === "refl") return { kind, flip: [d === 3 ? R.int(0, 2) : R.int(0, 1)] };
    if (kind === "proj") return { kind, axis: R.int(0, d - 1) };
    if (kind === "scale") return { kind, k: kval() };
    if (kind === "axis") return { kind, axis: R.int(0, d - 1), k: kval() };
    if (kind === "move") { const t = Array.from({ length: d }, () => F(R.int(tr[0], tr[1]))); if (t.every((v) => v.isZero())) t[0] = F(2); return { kind, t }; }
    return { kind };
  }

  function generate(level, d, R, nums = "s") {
    const k = level === "1" ? 2 : level === "3" ? 4 : 3, npts = level === "1" ? 1 : level === "3" ? 4 : 3;
    const tr = nums === "s" ? [-3, 3] : nums === "m" ? [-10, 10] : [-20, 30], pr = nums === "s" ? [-3, 4] : NUMS[nums];
    for (let t = 0; t < 2000; t++) {
      const ops = [];
      for (let i = 0; i < k; i++) ops.push(randomOp(R, d, level !== "1" || i === k - 1, tr));
      if (ops.filter((o) => o.kind === "proj").length > 1) continue;
      if (level !== "1" && !ops.some((o) => o.kind === "move")) continue;
      if (ops.some((o, i) => i && JSON.stringify(o) === JSON.stringify(ops[i - 1]))) continue;
      const Ms = ops.map((o) => opMatrix(o, d));
      const Tm = Ms.reduce((acc, M) => la.mul(M, acc), la.I(d + 1));
      const rev = Ms.reduceRight((acc, M) => la.mul(M, acc), la.I(d + 1));
      if (la.eqM(Tm, rev)) continue; // nech na poradí záleží
      const X = Array.from({ length: d + 1 }, (_, r) => Array.from({ length: npts }, () => F(r === d ? 1 : R.int(pr[0], pr[1]))));
      return { d, ops, Ms, Tm, X };
    }
    throw new Error("generator");
  }

  FT.register("transformacie", (el, opts) => {
    const ui = shell(el, { title: T("tr.title"), hint: T("tr.hint"), tips: tipsOf("tr") });
    let level = ["2", "3"].includes(opts.level) ? opts.level : "1", nums = numsOf(opts), d = opts.dim === "2" ? 2 : 3, task, mIns, tIn, xIn;
    ui.settings.append(
      select(T("tr.dim"), [["3", T("tr.dim3")], ["2", T("tr.dim2")]], String(d), (v) => { d = +v; fresh(); }),
      select(T("common.level"), ["1", "2", "3"].map((v) => [v, T("tr.level" + v)]), level, (v) => { level = v; fresh(); }),
      numsSelect(nums, (v) => { nums = v; fresh(); }));

    function fresh() {
      task = generate(level, d, rng(newSeed()), nums);
      const n = d + 1, pts = task.X[0].length;
      ui.body.innerHTML = "";
      ui.body.append(h("p", { class: "ft-task", html: T(pts === 1 ? "tr.task1" : "tr.task3") }),
        h("ol", { class: "tr-ops" }, task.ops.map((o) => h("li", { html: opText(o, d) }))),
        h("div", { class: "ft-row" }, h("span", { text: pts === 1 ? T("tr.point") : T("tr.points") }), matrixView(task.X)));
      mIns = task.ops.map(() => matrixInput(n, n));
      ui.body.append(h("p", { class: "ft-sec", text: T("tr.s1") }), h("p", { class: "muted ft-small", html: T("tr.s1_help") }),
        h("div", { class: "tr-mats" }, mIns.map((mi, i) => h("div", { class: "ft-row" }, h("span", { html: `T${sub(i + 1)} =` }), mi.el))));
      tIn = matrixInput(n, n);
      const order = task.ops.map((_, i) => `T${sub(task.ops.length - i)}`).join("·");
      ui.body.append(h("p", { class: "ft-sec", text: T("tr.s2") }), h("div", { class: "ft-row" }, h("span", { html: `T = ${order} =` }), tIn.el));
      xIn = matrixInput(n, pts);
      ui.body.append(h("p", { class: "ft-sec", text: T("tr.s3") }), h("div", { class: "ft-row" }, h("span", { text: "X' = T·X =" }), xIn.el));
      ui.fb.hidden = ui.hint.hidden = ui.sol.hidden = true;
    }

    function cmp(mi, E) {
      let bad = 0;
      mi.clearMarks();
      mi.values().forEach((r, i) => r.forEach((v, j) => { const ok = v !== null && v.eq(E[i][j]); mi.mark(i, j, ok); if (!ok) bad++; }));
      return bad;
    }

    function check() {
      const msgs = [];
      const got = mIns.map((mi) => mi.values());
      mIns.forEach((mi, i) => { const b = cmp(mi, task.Ms[i]); ui.part(`T${sub(1)} … T${sub(mIns.length)}`, !b); if (b) msgs.push(T("tr.mi_bad", { i: i + 1, cnt: b })); });
      const use = got.map((M, i) => (la.hasNull(M) ? task.Ms[i] : M));
      const expT = use.reduce((acc, M) => la.mul(M, acc), la.I(d + 1));
      const tv = tIn.values();
      const bT = cmp(tIn, expT);
      ui.part("T", !bT);
      if (bT) {
        const rev = use.reduceRight((acc, M) => la.mul(M, acc), la.I(d + 1));
        msgs.push(!la.hasNull(tv) && la.eqM(tv, rev) ? T("tr.order_bad") : T("tr.t_bad", { cnt: bT }));
      }
      const bX = cmp(xIn, la.mul(la.hasNull(tv) ? expT : tv, task.X));
      if (bX) msgs.push(T("tr.x_bad", { cnt: bX }));
      ui.part("X'", !bX);
      feedback(ui.fb, !msgs.length, msgs);
    }

    function hint() {
      let txt;
      const i = mIns.findIndex((mi, k) => !la.eqM(mi.values(), task.Ms[k]));
      if (i >= 0) txt = T("tr.goal_m", { i: i + 1, what: T("tr.eff_" + task.ops[i].kind) });
      else if (!la.eqM(tIn.values(), task.Tm)) txt = T("tr.goal_t", { first: `T${sub(1)}`, last: `T${sub(task.ops.length)}` });
      else txt = T("tr.goal_x");
      ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${txt}</p>`;
      ui.hint.hidden = false;
    }

    function solution() {
      mIns.forEach((mi, i) => mi.set(task.Ms[i]));
      tIn.set(task.Tm);
      const X2 = la.mul(task.Tm, task.X);
      xIn.set(X2);
      ui.sol.innerHTML = "";
      ui.sol.append(h("p", { class: "ft-sec", text: T("common.solution") }),
        h("div", { class: "ft-row" }, ...task.Ms.flatMap((M, i) => [h("span", { html: `T${sub(i + 1)} =` }), matrixView(M)])),
        h("div", { class: "ft-row" }, h("span", { text: "T =" }), matrixView(task.Tm), h("span", { text: "X' =" }), matrixView(X2)),
        h("p", { html: T("tr.sol_note") }));
      ui.sol.hidden = false;
      check();
    }

    ui.btn(T("common.check"), check, true);
    ui.btn(T("common.hint"), hint);
    ui.btn(T("common.solution"), solution);
    ui.btn(T("common.new"), fresh);
    fresh();
  });

  window.FT.tr3d = { generate, opMatrix };
})();
