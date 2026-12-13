/* FIIX: тренажёр LU rozklad (Doolittle: lᵢᵢ = 1, alebo Crout: uᵢᵢ = 1), potom
   - sústava: L·y = b zhora nadol, U·x = y zdola nahor;
   - inverzia: L⁻¹, U⁻¹ a A⁻¹ = U⁻¹·L⁻¹.
   Každá ďalšia časť sa kontroluje od matíc, ktoré zapísal študent (chyba v L nepokazí hodnotenie y). */
(function () {
  "use strict";
  const { T, F, h, rng, newSeed, shell, select, feedback, matrixView, matrixInput, numHTML, numMatches, markInput, la, sub, NUMS, numsOf, numsSelect } = window.FT;
  const tipsOf = (g) => { const t = []; for (let i = 1; T(`${g}.tip${i}`) !== `${g}.tip${i}`; i++) t.push(T(`${g}.tip${i}`)); return t; };

  const VZOR = { A: [[2, 1, 1], [4, 3, 3], [8, 7, 9]], b: [1, 5, 19] };

  function decompose(A, crout) {
    const n = A.length, L = la.I(n).map((r) => r.map(() => F(0))), U = L.map((r) => r.slice());
    for (let i = 0; i < n; i++) {
      if (crout) {
        for (let r = i; r < n; r++) { let s = A[r][i]; for (let k = 0; k < i; k++) s = s.sub(L[r][k].mul(U[k][i])); L[r][i] = s; }
        U[i][i] = F(1);
        for (let c = i + 1; c < n; c++) { let s = A[i][c]; for (let k = 0; k < i; k++) s = s.sub(L[i][k].mul(U[k][c])); if (L[i][i].isZero()) return null; U[i][c] = s.div(L[i][i]); }
      } else {
        for (let c = i; c < n; c++) { let s = A[i][c]; for (let k = 0; k < i; k++) s = s.sub(L[i][k].mul(U[k][c])); U[i][c] = s; }
        L[i][i] = F(1);
        for (let r = i + 1; r < n; r++) { let s = A[r][i]; for (let k = 0; k < i; k++) s = s.sub(L[r][k].mul(U[k][i])); if (U[i][i].isZero()) return null; L[r][i] = s.div(U[i][i]); }
      }
    }
    return { L, U };
  }
  const forward = (L, b) => { const y = []; b.forEach((bi, i) => { let s = bi; for (let k = 0; k < i; k++) s = s.sub(L[i][k].mul(y[k])); y.push(s.div(L[i][i])); }); return y; };
  const backward = (U, y) => { const n = y.length, x = Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s = s.sub(U[i][k].mul(x[k])); x[i] = s.div(U[i][i]); } return x; };

  /** Väčšie čísla alebo 5 × 5: prvky L a U do ±5, prvky A v rozsahu zvolených čísel. */
  function generateBig(level, crout, R, nums) {
    const n = level === "3" ? 5 : level === "2" ? 4 : 3, [lo, hi] = nums === "s" ? [-20, 20] : NUMS[nums];
    const k = nums === "l" ? 5 : nums === "m" ? 4 : 3, xr = nums === "l" ? 9 : nums === "m" ? 6 : 3;
    const big = nums === "s" ? 0 : hi / 2;
    for (let t = 0; t < 6000; t++) {
      const L = la.I(n), U = la.I(n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (i > j) L[i][j] = F(R.int(-k, k));
        if (i < j) U[i][j] = F(R.int(-k, k));
      }
      for (let i = 0; i < n; i++) (crout ? L : U)[i][i] = F(R.pick([-2, -1, 1, 2, 3]));
      const A = la.mul(L, U), flat = A.flat().map((v) => v.val());
      if (flat.some((v) => v < lo || v > hi) || flat.filter((v) => v === 0).length > n - 1) continue;
      if (big && flat.filter((v) => Math.abs(v) >= big).length < n - 1) continue;
      const x = Array.from({ length: n }, () => F(R.int(-xr, xr)));
      const b = A.map((r) => r.reduce((s, a, j) => s.add(a.mul(x[j])), F(0)));
      if (b.some((v) => Math.abs(v.val()) > (nums === "l" ? 300 : nums === "m" ? 150 : 60))) continue;
      return { A, b };
    }
    throw new Error("generator");
  }

  function generate(level, crout, R, nums = "s") {
    if (level === "vzor") return { A: la.fromInt(VZOR.A), b: VZOR.b.map((v) => F(v)) };
    if (nums !== "s" || level === "3") return generateBig(level, crout, R, nums);
    const n = level === "2" ? 4 : 3;
    for (let t = 0; t < 4000; t++) {
      const L = la.I(n), U = la.I(n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (i > j) L[i][j] = F(R.int(-3, 3));
        if (i < j) U[i][j] = F(R.int(-3, 3));
      }
      const diag = () => F(R.pick([-2, -1, 1, 2, 3]));
      for (let i = 0; i < n; i++) (crout ? L : U)[i][i] = diag();
      const A = la.mul(L, U);
      if (A.flat().some((v) => Math.abs(v.val()) > 20) || A.flat().filter((v) => v.isZero()).length > 2) continue;
      const x = Array.from({ length: n }, () => F(R.int(-3, 3)));
      const b = A.map((r) => r.reduce((s, a, j) => s.add(a.mul(x[j])), F(0)));
      if (b.some((v) => Math.abs(v.val()) > 40)) continue;
      return { A, b };
    }
    throw new Error("generator");
  }

  /** Vstup trojuholníkovej matice: pevné nuly a (ak unit) jednotky na diagonále. */
  function triInput(n, lower, unit) {
    const mi = matrixInput(n, n);
    mi.cells.forEach((r, i) => r.forEach((c, j) => {
      const fixed = lower ? j > i : j < i;
      if (fixed || (unit && i === j)) { c.value = fixed ? "0" : "1"; c.disabled = true; c.classList.add("ft-fixed"); }
    }));
    mi.free = (i, j) => !(lower ? j > i : j < i) && !(unit && i === j);
    return mi;
  }
  const vecInput = (n, name) => {
    const ins = [];
    const el = h("div", { class: "ft-row lu-vec" }, h("span", { text: name + " = (" }));
    for (let i = 0; i < n; i++) { const x = h("input", { class: "ft-cell", type: "text", autocomplete: "off", "aria-label": `${name}${i + 1}` }); ins.push(x); el.append(x); if (i < n - 1) el.append(h("span", { text: "," })); }
    el.append(h("span", { text: ")" }));
    return { el, ins, values: () => ins.map((x) => FT.parseNum(x.value)) };
  };

  FT.register("lu", (el, opts) => {
    const ui = shell(el, { title: T("lu.title"), hint: T("lu.hint"), tips: tipsOf("lu") });
    let level = ["1", "2", "3", "vzor"].includes(opts.level) ? opts.level : "1", nums = numsOf(opts);
    let crout = opts.variant === "crout", mode = opts.mode === "inv" ? "inv" : "sys";
    let task, n, Lin, Uin, yv, xv, Liin, Uiin, Aiin;
    ui.settings.append(
      select(T("common.level"), [["1", "3 × 3"], ["2", "4 × 4"], ["3", "5 × 5"], ["vzor", T("lu.vzor")]], level, (v) => { level = v; fresh(); }),
      numsSelect(nums, (v) => { nums = v; fresh(); }),
      select(T("lu.variant"), [["d", T("lu.doolittle")], ["c", T("lu.crout")]], crout ? "c" : "d", (v) => { crout = v === "c"; fresh(); }),
      select(T("lu.mode"), [["sys", T("lu.mode_sys")], ["inv", T("lu.mode_inv")]], mode, (v) => { mode = v; fresh(); }));

    function fresh() {
      task = generate(level, crout, rng(newSeed()), nums);
      n = task.A.length;
      const ref = decompose(task.A, crout);
      task.L = ref.L; task.U = ref.U;
      ui.body.innerHTML = "";
      ui.body.append(h("p", { class: "ft-task", text: T(mode === "sys" ? "lu.task_sys" : "lu.task_inv") }),
        h("div", { class: "ft-row" }, h("span", { text: "A =" }), matrixView(task.A), mode === "sys" ? h("span", { text: "  b =" }) : "", mode === "sys" ? matrixView(task.b.map((v) => [v])) : ""));
      Lin = triInput(n, true, !crout); Uin = triInput(n, false, crout);
      ui.body.append(h("p", { class: "ft-sec", text: T("lu.s1") }), h("p", { class: "muted ft-small", html: T(crout ? "lu.s1_help_c" : "lu.s1_help_d") }),
        h("div", { class: "ft-row lu-pair" }, h("span", { text: "L =" }), Lin.el, h("span", { text: "U =" }), Uin.el));
      if (mode === "sys") {
        yv = vecInput(n, "y"); xv = vecInput(n, "x");
        ui.body.append(h("p", { class: "ft-sec", text: T("lu.s2_sys") }), h("p", { class: "muted ft-small", html: T("lu.s2_sys_help") }), yv.el,
          h("p", { class: "ft-sec", text: T("lu.s3_sys") }), h("p", { class: "muted ft-small", html: T("lu.s3_sys_help") }), xv.el);
      } else {
        Liin = triInput(n, true, false); Uiin = triInput(n, false, false); Aiin = matrixInput(n, n);
        ui.body.append(h("p", { class: "ft-sec", text: T("lu.s2_inv") }), h("p", { class: "muted ft-small", html: T("lu.s2_inv_help") }),
          h("div", { class: "ft-row lu-pair" }, h("span", { html: "L<sup>−1</sup> =" }), Liin.el, h("span", { html: "U<sup>−1</sup> =" }), Uiin.el),
          h("p", { class: "ft-sec", text: T("lu.s3_inv") }),
          h("div", { class: "ft-row" }, h("span", { html: "A<sup>−1</sup> = U<sup>−1</sup>·L<sup>−1</sup> =" }), Aiin.el));
      }
      ui.fb.hidden = ui.hint.hidden = ui.sol.hidden = true;
    }

    /** Porovná vstup s očakávanou maticou; vráti počet chýb (prázdne = chyba). */
    function cmpMatrix(mi, E, free = () => true) {
      const V = mi.values();
      let bad = 0;
      mi.clearMarks();
      V.forEach((r, i) => r.forEach((v, j) => { if (!free(i, j)) return; const ok = v !== null && v.eq(E[i][j]); mi.mark(i, j, ok); if (!ok) bad++; }));
      return bad;
    }
    const cmpVec = (vec, E) => { let bad = 0; vec.ins.forEach((x, i) => { const ok = numMatches(x.value, E[i]); markInput(x, ok); if (!ok) bad++; }); return bad; };
    const full = (M) => !la.hasNull(M);

    function check() {
      const msgs = [];
      const badL = cmpMatrix(Lin, task.L, Lin.free), badU = cmpMatrix(Uin, task.U, Uin.free);
      if (badL) msgs.push(T("lu.L_bad", { cnt: badL }));
      if (badU) msgs.push(T("lu.U_bad", { cnt: badU }));
      ui.part("L", !badL); ui.part("U", !badU);
      const L = Lin.values(), U = Uin.values();
      const useL = full(L) && L.every((r, i) => !r[i].isZero()) ? L : task.L, useU = full(U) && U.every((r, i) => !r[i].isZero()) ? U : task.U;
      if (mode === "sys") {
        const y = forward(useL, task.b);
        const by = cmpVec(yv, y);
        if (by) msgs.push(T("lu.y_bad", { cnt: by }));
        ui.part("y", !by);
        const ys = yv.values(), useY = ys.every((v) => v !== null) ? ys : y;
        const bx = cmpVec(xv, backward(useU, useY));
        if (bx) msgs.push(T("lu.x_bad", { cnt: bx }));
        ui.part("x", !bx);
      } else {
        const Li = la.inv(useL), Ui = la.inv(useU);
        const bl = cmpMatrix(Liin, Li, Liin.free), bu = cmpMatrix(Uiin, Ui, Uiin.free);
        if (bl) msgs.push(T("lu.Li_bad", { cnt: bl }));
        if (bu) msgs.push(T("lu.Ui_bad", { cnt: bu }));
        ui.part("L⁻¹, U⁻¹", !bl && !bu);
        const Lv = Liin.values(), Uv = Uiin.values();
        const ba = cmpMatrix(Aiin, la.mul(full(Uv) ? Uv : Ui, full(Lv) ? Lv : Li));
        if (ba) msgs.push(T("lu.Ai_bad", { cnt: ba }));
        ui.part("A⁻¹", !ba);
      }
      feedback(ui.fb, !msgs.length, msgs);
    }

    // poradie výpočtu (Doolittle: riadok U, stĺpec L; Crout: stĺpec L, riadok U)
    function order() {
      const out = [];
      for (let i = 0; i < n; i++) {
        const rowU = [], colL = [];
        for (let c = crout ? i + 1 : i; c < n; c++) rowU.push(["U", i, c]);
        for (let r = crout ? i : i + 1; r < n; r++) colL.push(["L", r, i]);
        out.push(...(crout ? [...colL, ...rowU] : [...rowU, ...colL]));
      }
      return out;
    }

    function hint() {
      let txt = null;
      const L = Lin.values(), U = Uin.values();
      for (const [M, i, j] of order()) {
        const v = (M === "L" ? L : U)[i][j], E = (M === "L" ? task.L : task.U)[i][j];
        if (v !== null && v.eq(E)) continue;
        const terms = [];
        for (let k = 0; k < Math.min(i, j); k++) terms.push(`l${sub(i + 1)}${sub(k + 1)}·u${sub(k + 1)}${sub(j + 1)}`);
        const own = `${M === "L" ? "l" : "u"}${sub(i + 1)}${sub(j + 1)}`;
        const diag = M === "L" ? (crout ? "" : `·u${sub(j + 1)}${sub(j + 1)}`) : crout ? `l${sub(i + 1)}${sub(i + 1)}·` : "";
        txt = T("lu.goal_cell", { c: own, eq: `a${sub(i + 1)}${sub(j + 1)} = ${[...terms, (M === "U" ? diag + own : own + diag)].join(" + ")}` });
        break;
      }
      if (!txt) txt = T(mode === "sys" ? "lu.goal_sys" : "lu.goal_inv");
      ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${txt}</p>`;
      ui.hint.hidden = false;
    }

    function solution() {
      Lin.set(task.L); Uin.set(task.U);
      const out = [h("p", { class: "ft-sec", text: T("common.solution") }),
        h("div", { class: "ft-row" }, h("span", { text: "L =" }), matrixView(task.L), h("span", { text: "U =" }), matrixView(task.U))];
      if (mode === "sys") {
        const y = forward(task.L, task.b), x = backward(task.U, y);
        yv.ins.forEach((inp, i) => { inp.value = y[i].plain(); });
        xv.ins.forEach((inp, i) => { inp.value = x[i].plain(); });
        out.push(h("p", { html: T("lu.sol_y", { y: "(" + y.map(numHTML).join(", ") + ")" }) }),
          h("p", { html: T("lu.sol_x", { x: "(" + x.map(numHTML).join(", ") + ")" }) }));
      } else {
        const Li = la.inv(task.L), Ui = la.inv(task.U), Ai = la.mul(Ui, Li);
        Liin.set(Li); Uiin.set(Ui); Aiin.set(Ai);
        out.push(h("div", { class: "ft-row" }, h("span", { html: "L<sup>−1</sup> =" }), matrixView(Li), h("span", { html: "U<sup>−1</sup> =" }), matrixView(Ui)),
          h("div", { class: "ft-row" }, h("span", { html: "A<sup>−1</sup> = U<sup>−1</sup>·L<sup>−1</sup> =" }), matrixView(Ai)),
          h("p", { html: T("lu.sol_check") }));
      }
      ui.sol.innerHTML = "";
      ui.sol.append(...out);
      ui.sol.hidden = false;
      check();
    }

    ui.btn(T("common.check"), check, true);
    ui.btn(T("common.hint"), hint);
    ui.btn(T("common.solution"), solution);
    ui.btn(T("common.new"), fresh);
    fresh();
  });

  window.FT.lu = { decompose, forward, backward, generate, VZOR };
})();
