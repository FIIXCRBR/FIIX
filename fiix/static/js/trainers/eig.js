/* FIIX: тренажёр «vlastne-cisla»: charakteristický polynóm det(λI − A), vlastné čísla,
   bázy vlastných priestorov (uznáva sa každý nenulový vektor s A·v = λ·v) a diagonalizácia A·P = P·D. */
(function () {
  "use strict";
  const { T, F, h, rng, newSeed, shell, select, feedback, matrixView, matrixInput, numHTML, parseNum, markInput, la, sub, NUMS, numsOf, numsSelect } = window.FT;
  const tipsOf = (g) => { const t = []; for (let i = 1; T(`${g}.tip${i}`) !== `${g}.tip${i}`; i++) t.push(T(`${g}.tip${i}`)); return t; };

  /** Väčšie čísla: A = P·D·P⁻¹ s det P = ±1, vlastné čísla a prvky A v rozsahu zvolených čísel. */
  function generateBig(level, R, nums) {
    const n = level === "1" ? 2 : 3, [lo, hi] = NUMS[nums], ev0 = nums === "l" ? [-10, 15] : [-6, 8];
    for (let t = 0; t < 20000; t++) {
      const P = la.fromInt(Array.from({ length: n }, () => Array.from({ length: n }, () => R.int(-3, 3))));
      if (Math.abs(la.det(P).val()) !== 1) continue;
      let ev;
      if (level === "3") { const a = R.int(ev0[0], ev0[1]); let b = R.int(ev0[0], ev0[1]); if (b === a) b = a + 3; ev = [a, a, b]; }
      else { ev = []; while (ev.length < n) { const v = R.int(ev0[0], ev0[1]); if (!ev.includes(v)) ev.push(v); } }
      const D = la.I(n).map((r, i) => r.map((v, j) => (i === j ? F(ev[i]) : F(0))));
      const A = la.mul(la.mul(P, D), la.inv(P)), flat = A.flat().map((v) => v.val());
      if (flat.some((v) => v < lo || v > hi) || flat.filter((v) => v === 0).length > (n === 2 ? 1 : 3)) continue;
      if (flat.filter((v) => Math.abs(v) >= hi / 3).length < n) continue;
      return { A, n, ev: ev.slice().sort((a, b) => a - b) };
    }
    throw new Error("generator");
  }

  function generate(level, R, nums = "s") {
    if (nums !== "s") return generateBig(level, R, nums);
    const n = level === "1" ? 2 : 3;
    for (let t = 0; t < 5000; t++) {
      const P = la.fromInt(Array.from({ length: n }, () => Array.from({ length: n }, () => R.int(-2, 2))));
      const dP = la.det(P).val();
      if (Math.abs(dP) !== 1) continue;
      let ev;
      if (level === "3") { const a = R.int(-2, 3); let b = R.int(-2, 4); if (b === a) b = a + 2; ev = [a, a, b]; }
      else { ev = []; while (ev.length < n) { const v = R.int(-3, 4); if (!ev.includes(v)) ev.push(v); } }
      const D = la.I(n).map((r, i) => r.map((v, j) => (i === j ? F(ev[i]) : F(0))));
      const A = la.mul(la.mul(P, D), la.inv(P));
      if (A.flat().some((v) => !v.isInt() || Math.abs(v.val()) > 9)) continue;
      if (A.flat().filter((v) => v.isZero()).length > (n === 2 ? 1 : 3)) continue;
      return { A, n, ev: ev.slice().sort((a, b) => a - b) };
    }
    throw new Error("generator");
  }

  /** Koeficienty det(λI − A) = λⁿ + cₙ₋₁λⁿ⁻¹ + … + c₀, vracia [cₙ₋₁, …, c₀]. */
  function charPoly(A) {
    const n = A.length, tr = A.reduce((s, r, i) => s.add(r[i]), F(0)), det = la.det(A);
    if (n === 2) return [tr.neg(), det];
    let m2 = F(0);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) m2 = m2.add(A[i][i].mul(A[j][j]).sub(A[i][j].mul(A[j][i])));
    return [tr.neg(), m2, det.neg()];
  }

  /** Rozmer jadra (A − λI) cez RREF. */
  function nullity(A, lam) {
    const n = A.length, M = A.map((r, i) => r.map((v, j) => (i === j ? v.sub(lam) : v)));
    let rank = 0;
    for (let c = 0; c < n && rank < n; c++) {
      const p = M.findIndex((r, i) => i >= rank && !r[c].isZero());
      if (p < 0) continue;
      [M[rank], M[p]] = [M[p], M[rank]];
      for (let i = 0; i < n; i++) if (i !== rank && !M[i][c].isZero()) { const f = M[i][c].div(M[rank][c]); M[i] = M[i].map((v, j) => v.sub(f.mul(M[rank][j]))); }
      rank++;
    }
    return n - rank;
  }
  const colsToM = (vs) => vs[0].map((_, i) => vs.map((v) => v[i]));
  function independent(vs) {
    // rank stĺpcov = počet vektorov
    const M = colsToM(vs).map((r) => r.slice());
    const rows = M.length, cols = vs.length;
    let rank = 0;
    for (let c = 0; c < cols && rank < rows; c++) {
      const p = M.findIndex((r, i) => i >= rank && !r[c].isZero());
      if (p < 0) continue;
      [M[rank], M[p]] = [M[p], M[rank]];
      for (let i = 0; i < rows; i++) if (i !== rank && !M[i][c].isZero()) { const f = M[i][c].div(M[rank][c]); M[i] = M[i].map((v, j) => v.sub(f.mul(M[rank][j]))); }
      rank++;
    }
    return rank === cols;
  }

  function eigvec(A, lam) {
    // báza jadra (A − λI) z RREF
    const n = A.length, M = A.map((r, i) => r.map((v, j) => (i === j ? v.sub(lam) : v)));
    const piv = [];
    let rank = 0;
    for (let c = 0; c < n && rank < n; c++) {
      const p = M.findIndex((r, i) => i >= rank && !r[c].isZero());
      if (p < 0) continue;
      [M[rank], M[p]] = [M[p], M[rank]];
      const k = M[rank][c]; M[rank] = M[rank].map((v) => v.div(k));
      for (let i = 0; i < n; i++) if (i !== rank && !M[i][c].isZero()) { const f = M[i][c]; M[i] = M[i].map((v, j) => v.sub(f.mul(M[rank][j]))); }
      piv.push(c); rank++;
    }
    const free = [...Array(n).keys()].filter((c) => !piv.includes(c));
    return free.map((fc) => {
      const v = Array.from({ length: n }, (_, j) => F(j === fc ? 1 : 0));
      piv.forEach((pc, r) => { v[pc] = M[r][fc].neg(); });
      const den = v.reduce((l, x) => (l * x.d) / FT.gcd(l, x.d), 1);
      return v.map((x) => x.mul(den));
    });
  }

  const parseList = (raw) => raw.split(/[,;\s]+/).filter(Boolean).map(parseNum);

  FT.register("vlastne-cisla", (el, opts) => {
    const ui = shell(el, { title: T("eig.title"), hint: T("eig.hint"), tips: tipsOf("eig") });
    let level = ["1", "2", "3"].includes(opts.level) ? opts.level : "1", nums = numsOf(opts), task, cIns, lIn, vecBox, vecIns, PIn, DIn;
    ui.settings.append(select(T("common.level"), [["1", T("eig.level1")], ["2", T("eig.level2")], ["3", T("eig.level3")]], level, (v) => { level = v; fresh(); }),
      numsSelect(nums, (v) => { nums = v; fresh(); }));

    const distinct = () => [...new Set(task.ev)];

    function fresh() {
      task = generate(level, rng(newSeed()), nums);
      const n = task.n;
      ui.body.innerHTML = "";
      ui.body.append(h("p", { class: "ft-task", text: T("eig.task") }), h("div", { class: "ft-row" }, h("span", { text: "A =" }), matrixView(task.A)));
      cIns = [];
      const poly = h("div", { class: "ft-row eig-poly" }, h("span", { html: `det(λI − A) = λ<sup>${n}</sup>` }));
      for (let k = n - 1; k >= 0; k--) {
        const inp = h("input", { class: "ft-cell", type: "text", autocomplete: "off", "aria-label": `c${k}` });
        cIns.push(inp);
        poly.append(h("span", { text: "+" }), inp, h("span", { html: k ? `λ${k > 1 ? `<sup>${k}</sup>` : ""}` : "" }));
      }
      lIn = h("input", { class: "ft-cell eig-list", type: "text", autocomplete: "off", placeholder: n === 2 ? "−1, 3" : "1, 1, 4", "aria-label": "λ" });
      vecBox = h("div", {});
      lIn.addEventListener("change", buildVecs);
      PIn = matrixInput(n, n); DIn = matrixInput(n, n);
      ui.body.append(h("p", { class: "ft-sec", text: T("eig.s1") }), h("p", { class: "muted ft-small", html: T("eig.s1_help") }), poly,
        h("p", { class: "ft-sec", text: T("eig.s2") }), h("div", { class: "ft-row" }, h("span", { text: "λ =" }), lIn, h("span", { class: "muted ft-small", text: T("eig.s2_help") })),
        h("p", { class: "ft-sec", text: T("eig.s3") }), h("p", { class: "muted ft-small", html: T("eig.s3_help") }), vecBox,
        h("p", { class: "ft-sec", text: T("eig.s4") }), h("p", { class: "muted ft-small", html: T("eig.s4_help") }),
        h("div", { class: "ft-row" }, h("span", { text: "P =" }), PIn.el, h("span", { text: "D =" }), DIn.el));
      buildVecs();
      ui.fb.hidden = ui.hint.hidden = ui.sol.hidden = true;
    }

    /** Riadky vektorov pre každé zapísané (rôzne) vlastné číslo; počet = jeho násobnosť v zozname. */
    function buildVecs() {
      const n = task.n;
      const vals = parseList(lIn.value).filter((v) => v !== null);
      const groups = [];
      vals.forEach((v) => { const g = groups.find((x) => x.lam.eq(v)); if (g) g.m++; else groups.push({ lam: v, m: 1 }); });
      const old = new Map((vecIns || []).map((g) => [g.lam.plain(), g.ins.map((r) => r.map((x) => x.value))]));
      vecBox.innerHTML = "";
      vecIns = groups.map((g) => {
        const prev = old.get(g.lam.plain()) || [];
        const ins = [];
        const row = h("div", { class: "ft-row eig-vecs" }, h("span", { html: `λ = ${numHTML(g.lam)}:` }));
        for (let k = 0; k < g.m; k++) {
          const v = [];
          row.append(h("span", { text: "(" }));
          for (let i = 0; i < n; i++) { const x = h("input", { class: "ft-cell", type: "text", autocomplete: "off", "aria-label": `v${k + 1},${i + 1}` }); x.value = (prev[k] || [])[i] || ""; v.push(x); row.append(x); if (i < n - 1) row.append(h("span", { text: "," })); }
          row.append(h("span", { text: ")" }));
          ins.push(v);
        }
        vecBox.append(row);
        return { lam: g.lam, m: g.m, ins };
      });
      if (!groups.length) vecBox.append(h("p", { class: "muted", text: T("eig.vec_first") }));
    }

    function check() {
      const msgs = [], A = task.A, n = task.n, cp = charPoly(A);
      cIns.forEach((inp, k) => { const v = parseNum(inp.value); const ok = v !== null && v.eq(cp[k]); markInput(inp, ok); if (!ok) msgs.push(T("eig.c_bad")); });
      ui.part("p(λ)", !msgs.length);
      const vals = parseList(lIn.value);
      const sorted = vals.every((v) => v !== null) ? vals.map((v) => v.val()).sort((a, b) => a - b) : null;
      const okL = sorted && sorted.length === n && sorted.every((v, i) => v === task.ev[i]);
      markInput(lIn, !!okL);
      if (!okL) msgs.push(T(lIn.value.trim() ? "eig.l_bad" : "eig.l_empty"));
      ui.part("λ", !!okL);
      const mV = msgs.length;
      // vektory: overenie A·v = λ·v pre každé zapísané λ, ktoré je naozaj vlastné
      const allVecs = [];
      for (const g of vecIns || []) {
        const real = task.ev.some((e) => g.lam.eq(e));
        const dim = real ? nullity(A, g.lam) : 0;
        const vs = [];
        g.ins.forEach((v, k) => {
          const vals2 = v.map((x) => parseNum(x.value));
          if (k >= dim) { v.forEach((x) => { x.classList.remove("is-ok", "is-bad"); if (!x.value.trim()) return; markInput(x, false); }); return; }
          const ok = real && vals2.every((x) => x !== null) && vals2.some((x) => !x.isZero()) &&
            la.mul(A, vals2.map((x) => [x])).every((r, i) => r[0].eq(vals2[i].mul(g.lam)));
          v.forEach((x) => markInput(x, ok));
          if (!ok) msgs.push(T("eig.v_bad", { l: g.lam.toString() }));
          else vs.push(vals2);
        });
        if (vs.length > 1 && !independent(vs)) msgs.push(T("eig.v_dep", { l: g.lam.toString() }));
        allVecs.push(...vs);
        if (real && g.m > dim) msgs.push(T("eig.v_extra", { l: g.lam.toString(), d: dim }));
      }
      ui.part("v", okL && msgs.length === mV && allVecs.length === n);
      const mPD = msgs.length;
      // diagonalizácia
      PIn.clearMarks(); DIn.clearMarks();
      const P = PIn.values(), D = DIn.values();
      if (la.hasNull(P) || la.hasNull(D)) msgs.push(T("eig.pd_empty"));
      else {
        const diagOk = D.every((r, i) => r.every((v, j) => i === j || v.isZero()));
        const invOk = !la.det(P).isZero();
        const eqOk = la.eqM(la.mul(A, P), la.mul(P, D));
        const ok = diagOk && invOk && eqOk;
        PIn.cells.flat().forEach((c) => markInput(c, ok)); DIn.cells.flat().forEach((c) => markInput(c, ok));
        if (!diagOk) msgs.push(T("eig.d_diag"));
        else if (!invOk) msgs.push(T("eig.p_sing"));
        else if (!eqOk) msgs.push(T("eig.pd_bad"));
      }
      ui.part("P, D", msgs.length === mPD);
      feedback(ui.fb, !msgs.length, [...new Set(msgs)]);
    }

    function hint() {
      const cp = charPoly(task.A);
      let txt;
      if (!cIns.every((inp, k) => { const v = parseNum(inp.value); return v && v.eq(cp[k]); })) txt = T(task.n === 2 ? "eig.goal_c2" : "eig.goal_c3");
      else if (!lIn.classList.contains("is-ok") && !(parseList(lIn.value).length === task.n)) txt = T("eig.goal_l");
      else txt = T("eig.goal_v");
      ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${txt}</p>`;
      ui.hint.hidden = false;
    }

    function solution() {
      const A = task.A, cp = charPoly(A);
      cIns.forEach((inp, k) => { inp.value = cp[k].plain(); });
      lIn.value = task.ev.join(", ");
      buildVecs();
      const cols = [], dvals = [];
      for (const g of vecIns) {
        const basis = eigvec(A, g.lam);
        g.ins.forEach((v, k) => v.forEach((x, i) => { x.value = basis[k] ? basis[k][i].plain() : ""; }));
        basis.forEach((b) => { cols.push(b); dvals.push(g.lam); });
      }
      const P = colsToM(cols), D = la.I(task.n).map((r, i) => r.map((v, j) => (i === j ? dvals[i] : F(0))));
      PIn.set(P); DIn.set(D);
      const polyTxt = `λ<sup>${task.n}</sup>` + cp.map((c, k) => { const p = task.n - 1 - k; if (c.isZero()) return ""; const abs = c.n < 0 ? c.neg() : c; return ` ${c.n < 0 ? "−" : "+"} ${abs.isOne() && p ? "" : numHTML(abs)}${p ? "λ" + (p > 1 ? `<sup>${p}</sup>` : "") : ""}`; }).join("");
      ui.sol.innerHTML = "";
      ui.sol.append(h("p", { class: "ft-sec", text: T("common.solution") }),
        h("p", { html: `det(λI − A) = ${polyTxt}` }),
        h("p", { html: T("eig.sol_l", { l: task.ev.join(", ") }) }),
        ...vecIns.map((g) => h("p", { html: `λ = ${numHTML(g.lam)}: ` + eigvec(A, g.lam).map((b) => "(" + b.map(numHTML).join(", ") + ")").join(", ") })),
        h("div", { class: "ft-row" }, h("span", { text: "P =" }), matrixView(P), h("span", { text: "D =" }), matrixView(D)),
        h("p", { html: T("eig.sol_pd") }));
      ui.sol.hidden = false;
      check();
    }

    ui.btn(T("common.check"), check, true);
    ui.btn(T("common.hint"), hint);
    ui.btn(T("common.solution"), solution);
    ui.btn(T("common.new"), fresh);
    fresh();
  });

  window.FT.eig = { generate, charPoly, eigvec, nullity };
})();
