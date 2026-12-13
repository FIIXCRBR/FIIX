/* FIIX: тренажёры «determinant» (Laplaceov rozvoj podľa zvoleného riadku/stĺpca)
   и «cramer» (Cramerovo pravidlo: det A, det Aᵢ, xᵢ = det Aᵢ / det A; pri det A = 0 sa nedá použiť).
   Kontrola rozvoja ide podľa riadku/stĺpca, ktorý si zvolil študent. */
(function () {
  "use strict";
  const { T, F, h, rng, newSeed, shell, select, feedback, matrixView, numHTML, parseNum, numMatches, markInput, la, sub, NUMS, numsOf, numsSelect, niceMatrix } = window.FT;

  const tipsOf = (g) => { const t = []; for (let i = 1; T(`${g}.tip${i}`) !== `${g}.tip${i}`; i++) t.push(T(`${g}.tip${i}`)); return t; };
  const numIn = (label, cls = "") => h("input", { class: "ft-cell " + cls, type: "text", autocomplete: "off", spellcheck: "false", "aria-label": label });
  const zeros = (A) => A.flat().filter((v) => v.isZero()).length;

  function randMatrix(R, n, lo, hi, minZeros) {
    for (;;) {
      const A = Array.from({ length: n }, () => Array.from({ length: n }, () => R.int(lo, hi)));
      const z = A.flat().filter((v) => v === 0).length;
      if (z >= minZeros && z <= minZeros + 3) return la.fromInt(A);
    }
  }

  // ---------- determinant ----------
  /** Väčšie čísla: náhodné prvky v rozsahu (pri 5 × 5 s nulami, aby sa dalo rozvíjať). */
  function genDetBig(level, R, nums) {
    const n = level === "4" ? 5 : level === "1" ? 3 : 4, [lo, hi] = NUMS[nums] || [-4, 5];
    const zeros = n === 5 ? 9 : level === "2" ? 5 : n === 3 ? 1 : 3;
    const nz = () => { for (;;) { const v = R.int(Math.min(lo, -4), Math.max(hi, 5)); if (v) return v; } };
    for (let t = 0; t < 4000; t++) {
      const M = Array.from({ length: n }, () => Array.from({ length: n }, nz));
      R.shuffle([...Array(n * n).keys()]).slice(0, zeros + R.int(0, 2)).forEach((k) => { M[Math.floor(k / n)][k % n] = 0; });
      const A = la.fromInt(M);
      if (A.flat().filter((v) => Math.abs(v.val()) >= Math.max(hi, 5) / 2).length < n - 1) continue;
      if (la.det(A).isZero()) continue;
      return A;
    }
    throw new Error("generator");
  }

  function genDet(level, R, nums = "s") {
    if (nums !== "s" || level === "4") return genDetBig(level, R, nums);
    const n = level === "1" ? 3 : 4;
    for (let t = 0; t < 4000; t++) {
      const A = randMatrix(R, n, -4, 5, n === 3 ? 1 : level === "2" ? 5 : 3);
      const d = la.det(A).val();
      if (d === 0 || Math.abs(d) > (n === 3 ? 90 : 300)) continue;
      return A;
    }
    throw new Error("generator");
  }

  FT.register("determinant", (el, opts) => {
    const ui = shell(el, { title: T("det.title"), hint: T("det.hint"), tips: tipsOf("det") });
    let level = ["1", "2", "3", "4"].includes(opts.level) ? opts.level : "1", nums = numsOf(opts), A, n, line, rows = [], detIn;
    ui.settings.append(select(T("common.level"), ["1", "2", "3", "4"].map((v) => [v, T("det.level" + v)]), level, (v) => { level = v; fresh(); }),
      numsSelect(nums, (v) => { nums = v; fresh(); }));
    const head = h("div", {}), lineBox = h("div", {}), body = h("div", {});
    ui.body.append(head, lineBox, body);

    function fresh() {
      A = genDet(level, rng(newSeed()), nums);
      n = A.length;
      head.innerHTML = "";
      head.append(h("p", { class: "ft-task", text: T("det.task") }), h("div", { class: "ft-row" }, h("span", { text: "A =" }), matrixView(A)));
      lineBox.innerHTML = "";
      const opts2 = [["", "?"], ...[...Array(n).keys()].map((i) => ["r" + i, T("det.row", { k: i + 1 })]), ...[...Array(n).keys()].map((j) => ["c" + j, T("det.col", { k: j + 1 })])];
      lineBox.append(h("p", { class: "ft-sec", text: T("det.s1") }), select(T("det.line"), opts2, "", (v) => { line = v; build(); }));
      line = "";
      build();
      ui.fb.hidden = ui.hint.hidden = ui.sol.hidden = true;
    }

    const cellsOf = (ln) => { const k = +ln.slice(1); return [...Array(n).keys()].map((m) => (ln[0] === "r" ? [k, m] : [m, k])); };

    function build() {
      body.innerHTML = "";
      rows = [];
      if (!line) { body.append(h("p", { class: "muted", text: T("det.pick_line") })); return; }
      body.append(h("p", { class: "ft-sec", text: T("det.s2") }), h("p", { class: "muted ft-small", html: T("det.s2_help") }));
      const tb = h("tbody", {});
      for (const [i, j] of cellsOf(line)) {
        const sIn = numIn(`(−1)^${i + j + 2}`, "dt-sign"), mIn = numIn(`M${i + 1}${j + 1}`, "dt-minor");
        const a = A[i][j];
        if (a.isZero()) { mIn.placeholder = "—"; }
        tb.append(h("tr", {},
          h("td", { html: `a${sub(i + 1)}${sub(j + 1)} = ${numHTML(a)}` }),
          h("td", {}, h("span", { html: `(−1)<sup>${i + 1}+${j + 1}</sup> =` }), sIn),
          h("td", {}, h("span", { html: `M${sub(i + 1)}${sub(j + 1)} =` }), mIn),
          h("td", {}, h("details", { class: "dt-sub" }, h("summary", { text: T("det.show_minor") }), matrixView(la.minor(A, i, j))))));
        rows.push({ i, j, a, sIn, mIn });
      }
      detIn = numIn("det A", "dt-det");
      body.append(h("table", { class: "dt-tab" }, tb),
        h("p", { class: "ft-sec", text: T("det.s3") }),
        h("div", { class: "ft-row" }, h("span", { text: "det A =" }), detIn));
    }

    function check() {
      const msgs = [];
      if (!line) { ui.part(T("det.s2"), false); ui.part(T("det.s3"), false); feedback(ui.fb, false, [T("det.pick_line")]); return; }
      for (const r of rows) {
        const sign = (r.i + r.j) % 2 ? -1 : 1, M = la.det(la.minor(A, r.i, r.j));
        const sv = parseNum(r.sIn.value);
        const okS = sv !== null && sv.eq(sign);
        markInput(r.sIn, okS);
        if (!okS) msgs.push(T("det.sign_bad", { ij: `${r.i + 1}${r.j + 1}` }));
        if (r.a.isZero() && !r.mIn.value.trim()) { r.mIn.classList.remove("is-ok", "is-bad"); continue; }
        const okM = numMatches(r.mIn.value, M);
        markInput(r.mIn, okM);
        if (!okM) msgs.push(T(r.mIn.value.trim() ? "det.minor_bad" : "det.minor_empty", { ij: `${r.i + 1}${r.j + 1}` }));
      }
      ui.part(T("det.s2"), !msgs.length);
      const okD = numMatches(detIn.value, la.det(A));
      ui.part(T("det.s3"), okD);
      markInput(detIn, okD);
      if (!okD) msgs.push(T(detIn.value.trim() ? "det.det_bad" : "det.det_empty"));
      feedback(ui.fb, !msgs.length, msgs);
    }

    function hint() {
      let txt;
      if (!line) {
        const z = Math.max(...[...Array(n).keys()].flatMap((k) => [A[k], A.map((r) => r[k])]).map((l) => l.filter((v) => v.isZero()).length));
        txt = T("det.goal_line", { z });
      } else {
        const r = rows.find((x) => !x.sIn.value.trim() || (!x.a.isZero() && !x.mIn.value.trim()));
        if (r) txt = r.sIn.value.trim() ? T("det.goal_minor", { ij: `${sub(r.i + 1)}${sub(r.j + 1)}`, n: n - 1 }) : T("det.goal_sign");
        else txt = T("det.goal_sum");
      }
      ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${txt}</p>`;
      ui.hint.hidden = false;
    }

    function solution() {
      const lines = [...Array(n).keys()].flatMap((k) => [["r" + k, A[k]], ["c" + k, A.map((r) => r[k])]]);
      lines.sort((a, b) => b[1].filter((v) => v.isZero()).length - a[1].filter((v) => v.isZero()).length);
      line = lines[0][0];
      lineBox.querySelector("select").value = line;
      build();
      const terms = [];
      for (const r of rows) {
        const sign = (r.i + r.j) % 2 ? -1 : 1, M = la.det(la.minor(A, r.i, r.j));
        r.sIn.value = String(sign);
        if (!r.a.isZero()) { r.mIn.value = M.plain(); terms.push(`${sign < 0 ? "−" : "+"} ${numHTML(r.a)}·${numHTML(M)}`); }
      }
      detIn.value = la.det(A).plain();
      ui.sol.innerHTML = "";
      ui.sol.append(h("p", { class: "ft-sec", text: T("common.solution") }),
        h("p", { html: T("det.sol", { line: line[0] === "r" ? T("det.row", { k: +line.slice(1) + 1 }) : T("det.col", { k: +line.slice(1) + 1 }) }) }),
        h("p", { class: "ft-calc", html: `det A = ${terms.join(" ").replace(/^\+ /, "")} = <b>${numHTML(la.det(A))}</b>` }));
      ui.sol.hidden = false;
      check();
    }

    ui.btn(T("common.check"), check, true);
    ui.btn(T("common.hint"), hint);
    ui.btn(T("common.solution"), solution);
    ui.btn(T("common.new"), fresh);
    fresh();
  });

  // ---------- Cramer ----------
  const VARS = { 3: ["x", "y", "z"], 4: ["x", "y", "z", "w"] };
  // vzor z materiálu (s. 1–2)
  const VZOR = { A: [[-2, 0, 3, 0], [0, 1, 0, -3], [2, 3, -2, 0], [0, 0, -3, 2]], b: [14, 0, -1, -10] };

  /** Väčšie čísla: regulárna A z FT.niceMatrix (det A deliteľný malými číslami), x celé. */
  function genCramerBig(level, R, nums) {
    const n = level === "2" || level === "4" ? 4 : 3, [lo, hi] = NUMS[nums] || [-4, 4];
    const singular = (level === "3" || level === "4") && R.next() < 0.4;
    const xr = nums === "l" ? 9 : 6, bmax = nums === "l" ? 300 : 120;
    for (let t = 0; t < 400; t++) {
      let M = niceMatrix(R, n, Math.min(lo, -4), Math.max(hi, 4), [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8, 10, -10, 12, -12], 60);
      if (!M) continue;
      if (singular) { const p = R.pick([-2, -1, 1, 2]); M[n - 1] = M[0].map((v, j) => p * v + M[1][j]); if (M[n - 1].some((v) => v < Math.min(lo, -8) || v > Math.max(hi, 8))) continue; M = R.shuffle(M); }
      const A = la.fromInt(M);
      if (singular !== la.det(A).isZero()) continue;
      const x = Array.from({ length: n }, () => F(R.int(-xr, xr)));
      const b = A.map((r) => r.reduce((s, a, j) => s.add(a.mul(x[j])), F(0)));
      if (b.some((v) => Math.abs(v.val()) > bmax)) continue;
      return { A, b };
    }
    throw new Error("generator");
  }

  function genCramer(level, R, nums = "s") {
    if (level === "vzor") return { A: la.fromInt(VZOR.A), b: VZOR.b.map((v) => F(v)) };
    if (nums !== "s" || level === "4") return genCramerBig(level, R, nums);
    const n = level === "2" ? 4 : 3;
    const singular = level === "3" && R.next() < 0.4;
    for (let t = 0; t < 4000; t++) {
      let A = randMatrix(R, n, -4, 4, n === 3 ? 1 : 6);
      if (singular) { const p = R.pick([-2, -1, 1, 2]); A[n - 1] = A[0].map((v, j) => v.mul(p).add(A[1][j])); if (A[n - 1].some((v) => Math.abs(v.val()) > 8)) continue; A = R.shuffle(A); }
      const d = la.det(A).val();
      if (singular ? d !== 0 : d === 0 || Math.abs(d) > (n === 3 ? 60 : 120)) continue;
      const x = Array.from({ length: n }, () => F(R.int(-4, 4)));
      const b = A.map((r) => r.reduce((s, a, j) => s.add(a.mul(x[j])), F(0)));
      if (b.some((v) => Math.abs(v.val()) > 30)) continue;
      return { A, b };
    }
    throw new Error("generator");
  }

  function eqHTML(row, rhs, vars) {
    let s = "";
    row.forEach((a, j) => {
      if (a.isZero()) return;
      const abs = a.n < 0 ? a.neg() : a, c = abs.isOne() ? "" : numHTML(abs);
      s += (s ? (a.n < 0 ? " − " : " + ") : a.n < 0 ? "−" : "") + c + vars[j];
    });
    return `${s || "0"} = ${numHTML(rhs)}`;
  }

  FT.register("cramer", (el, opts) => {
    const ui = shell(el, { title: T("cramer.title"), hint: T("cramer.hint"), tips: tipsOf("cramer") });
    let level = ["1", "2", "3", "4", "vzor"].includes(opts.level) ? opts.level : "1", nums = numsOf(opts), task, n, V, detIn, dIns, xIns, kindIn;
    ui.settings.append(select(T("common.level"), [...["1", "2", "3", "4"].map((v) => [v, T("cramer.level" + v)]), ["vzor", T("cramer.vzor")]], level, (v) => { level = v; fresh(); }),
      numsSelect(nums, (v) => { nums = v; fresh(); }));

    const Ai = (i) => task.A.map((r, k) => r.map((v, j) => (j === i ? task.b[k] : v)));

    function fresh() {
      task = genCramer(level, rng(newSeed()), nums);
      n = task.A.length; V = VARS[n];
      ui.body.innerHTML = "";
      ui.body.append(h("p", { class: "ft-task", text: T("cramer.task") }),
        h("div", { class: "ft-system" }, task.A.map((r, i) => h("div", { html: eqHTML(r, task.b[i], V) }))));
      detIn = numIn("det A");
      ui.body.append(h("p", { class: "ft-sec", text: T("cramer.s1") }),
        h("div", { class: "ft-row" }, h("span", { text: "det A =" }), detIn));
      const radios = h("div", { class: "ft-radios" });
      kindIn = {};
      for (const k of ["ok", "zero"]) {
        const inp = h("input", { type: "radio", name: "cr-" + Math.random().toString(36).slice(2), value: k, onchange: sync });
        kindIn[k] = inp;
        radios.append(h("label", { class: "ft-radio" }, inp, " ", T("cramer.kind_" + k)));
      }
      ui.body.append(radios);
      dIns = []; xIns = [];
      const grid = h("div", { class: "cr-grid" });
      for (let i = 0; i < n; i++) {
        const d = numIn(`det A${i + 1}`), x = numIn(V[i]);
        dIns.push(d); xIns.push(x);
        grid.append(h("div", { class: "cr-item" },
          h("div", { class: "ft-row" }, h("span", { html: `det A${sub(i + 1)} =` }), d),
          h("details", { class: "dt-sub" }, h("summary", { text: T("cramer.show_ai", { i: i + 1, v: V[i] }) }), matrixView(Ai(i))),
          h("div", { class: "ft-row" }, h("span", { html: `${V[i]} = det A${sub(i + 1)} / det A =` }), x)));
      }
      ui.body.append(h("p", { class: "ft-sec", text: T("cramer.s2") }), h("p", { class: "muted ft-small", html: T("cramer.s2_help") }), grid);
      ui.fb.hidden = ui.hint.hidden = ui.sol.hidden = true;
      sync();
    }

    function sync() {
      const zero = kindIn.zero.checked;
      [...dIns, ...xIns].forEach((x) => { x.disabled = zero; });
    }

    function check() {
      const msgs = [], D = la.det(task.A);
      const okD = numMatches(detIn.value, D);
      markInput(detIn, okD);
      if (!okD) msgs.push(T(detIn.value.trim() ? "cramer.det_bad" : "cramer.det_empty"));
      const kind = kindIn.ok.checked ? "ok" : kindIn.zero.checked ? "zero" : null;
      const exp = D.isZero() ? "zero" : "ok";
      if (!kind) msgs.push(T("cramer.kind_missing"));
      else if (kind !== exp) msgs.push(T(exp === "zero" ? "cramer.err_zero" : "cramer.err_ok"));
      ui.part("det A", okD && kind === exp);
      const pD = `det A${sub(1)} … det A${sub(n)}`, pX = V.slice(0, n).join(", ");
      if (kind === exp && kind === "ok") {
        for (let i = 0; i < n; i++) {
          const Di = la.det(Ai(i));
          const okI = numMatches(dIns[i].value, Di);
          markInput(dIns[i], okI);
          ui.part(pD, okI);
          if (!okI) msgs.push(T(dIns[i].value.trim() ? "cramer.di_bad" : "cramer.di_empty", { i: i + 1 }));
          const okX = numMatches(xIns[i].value, Di.div(D));
          markInput(xIns[i], okX);
          ui.part(pX, okX);
          if (!okX) msgs.push(T(xIns[i].value.trim() ? "cramer.x_bad" : "cramer.x_empty", { v: V[i] }));
        }
      } else if (exp === "ok") { ui.part(pD, false); ui.part(pX, false); }
      feedback(ui.fb, !msgs.length, msgs);
    }

    function hint() {
      let txt;
      const D = la.det(task.A);
      if (!numMatches(detIn.value, D)) txt = T("cramer.goal_det");
      else if (!kindIn.ok.checked && !kindIn.zero.checked) txt = T(D.isZero() ? "cramer.goal_zero" : "cramer.goal_kind");
      else if (D.isZero()) txt = T("cramer.goal_zero");
      else {
        const i = dIns.findIndex((d, k) => !numMatches(d.value, la.det(Ai(k))));
        if (i >= 0) txt = T("cramer.goal_di", { i: i + 1, v: V[i] });
        else txt = T("cramer.goal_x");
      }
      ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${txt}</p>`;
      ui.hint.hidden = false;
    }

    function solution() {
      const D = la.det(task.A);
      detIn.value = D.plain();
      const out = [h("p", { class: "ft-sec", text: T("common.solution") }), h("p", { html: `det A = <b>${numHTML(D)}</b>` })];
      if (D.isZero()) {
        kindIn.zero.checked = true; sync();
        out.push(h("p", { html: T("cramer.sol_zero") }));
      } else {
        kindIn.ok.checked = true; sync();
        const xs = [];
        for (let i = 0; i < n; i++) {
          const Di = la.det(Ai(i)), x = Di.div(D);
          dIns[i].value = Di.plain(); xIns[i].value = x.plain(); xs.push(x);
          out.push(h("p", { html: `det A${sub(i + 1)} = ${numHTML(Di)}, &nbsp; ${V[i]} = ${numHTML(Di)} / ${numHTML(D)} = <b>${numHTML(x)}</b>` }));
        }
        out.push(h("p", { html: T("cramer.sol_k", { k: "{[" + xs.map(numHTML).join(", ") + "]}" }) }),
          h("p", { class: "ft-sec-sm", text: T("cramer.sol_check") }),
          h("div", { class: "ft-calc" }, task.A.map((r, i) => h("div", { html: r.map((a, j) => `${numHTML(a)}·(${numHTML(xs[j])})`).join(" + ") + ` = ${numHTML(task.b[i])} ✓` }))));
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

  window.FT.cramer = { genDet, genCramer, VZOR };
  FT.gen = Object.assign(FT.gen || {}, { determinant: genDet, cramer: genCramer });
})();
