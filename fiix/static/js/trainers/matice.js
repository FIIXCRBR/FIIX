/* FIIX: тренажёр «nasobenie»: súčin matíc A·B. Študent najprv určí rozmer výsledku (alebo že súčin
   nie je definovaný), potom vyplní prvky cᵢⱼ = i-ty riadok A · j-ty stĺpec B. */
(function () {
  "use strict";
  const { T, h, rng, newSeed, shell, select, NUMS, numsOf, numsSelect, feedback, matrixView, matrixInput, numHTML, la, sub } = window.FT;
  const tipsOf = (g) => { const t = []; for (let i = 1; T(`${g}.tip${i}`) !== `${g}.tip${i}`; i++) t.push(T(`${g}.tip${i}`)); return t; };

  function generate(level, R, nums = "s") {
    const [lo, hi] = nums === "s" ? [-4, 5] : NUMS[nums];
    if (level === "3") {
      // väčšie matice: A je m × n, B je n × p, m, p od 2 do 4, n od 3 do 5
      const m = R.int(2, 4), n = R.int(3, 5), p = R.int(2, 4);
      const M = (r, c) => la.fromInt(Array.from({ length: r }, () => Array.from({ length: c }, () => R.int(lo, hi))));
      return { A: M(m, n), B: M(n, p) };
    }
    const dims = () => [R.int(1, 3), R.int(2, 4)];
    const [m, n] = dims();
    let n2 = n;
    if (level === "2" && R.next() < 0.3) n2 = R.pick([1, 2, 3, 4].filter((k) => k !== n));
    const p = R.int(1, 3) + (m === 1 ? 1 : 0);
    const M = (r, c) => la.fromInt(Array.from({ length: r }, () => Array.from({ length: c }, () => R.int(lo, hi))));
    return { A: M(m, n), B: M(n2, p) };
  }

  FT.register("nasobenie", (el, opts) => {
    const ui = shell(el, { title: T("nas.title"), hint: T("nas.hint"), tips: tipsOf("nas") });
    let level = ["2", "3"].includes(opts.level) ? opts.level : "1", nums = numsOf(opts), task, mIn, pIn, undef, grid, gridBox;
    ui.settings.append(select(T("common.level"), ["1", "2", "3"].map((v) => [v, T("nas.level" + v)]), level, (v) => { level = v; fresh(); }),
      numsSelect(nums, (v) => { nums = v; fresh(); }));

    function fresh() {
      task = generate(level, rng(newSeed()), nums);
      const { A, B } = task;
      ui.body.innerHTML = "";
      mIn = h("input", { class: "ft-cell", type: "text", autocomplete: "off", "aria-label": T("nas.rows"), oninput: build });
      pIn = h("input", { class: "ft-cell", type: "text", autocomplete: "off", "aria-label": T("nas.cols"), oninput: build });
      undef = h("input", { type: "checkbox", onchange: build });
      gridBox = h("div", {});
      ui.body.append(h("p", { class: "ft-task", text: T("nas.task") }),
        h("div", { class: "ft-row" }, h("span", { text: "A =" }), matrixView(A), h("span", { text: "B =" }), matrixView(B)),
        h("p", { class: "ft-sec", text: T("nas.s1") }),
        h("div", { class: "ft-row" }, h("span", { text: "A·B:" }), mIn, h("span", { text: "×" }), pIn),
        h("label", { class: "ft-row" }, undef, h("span", { text: T("nas.undef") })),
        h("p", { class: "ft-sec", text: T("nas.s2") }), gridBox);
      grid = null;
      build();
      ui.fb.hidden = ui.hint.hidden = ui.sol.hidden = true;
    }

    function build() {
      const m = +mIn.value, p = +pIn.value;
      [mIn, pIn].forEach((x) => { x.disabled = undef.checked; });
      const ok = !undef.checked && Number.isInteger(m) && Number.isInteger(p) && m >= 1 && p >= 1 && m <= 5 && p <= 5;
      if (!ok) { gridBox.innerHTML = ""; grid = null; gridBox.append(h("p", { class: "muted", text: T(undef.checked ? "nas.no_grid" : "nas.dims_first") })); return; }
      if (grid && grid.rows === m && grid.cols === p) return;
      const old = grid ? grid.get() : null;
      grid = matrixInput(m, p);
      if (old) old.forEach((r, i) => r.forEach((v, j) => { if (i < m && j < p) grid.cells[i][j].value = v; }));
      gridBox.innerHTML = "";
      gridBox.append(h("div", { class: "ft-row" }, h("span", { text: "C = A·B =" }), grid.el));
    }

    const defined = () => task.A[0].length === task.B.length;

    function check() {
      const msgs = [], { A, B } = task;
      let okDims = true, okCells = true;
      [mIn, pIn].forEach((x) => x.classList.remove("is-ok", "is-bad"));
      if (!defined()) {
        if (!undef.checked) { okDims = false; msgs.push(T("nas.should_undef", { n: A[0].length, k: B.length })); }
      } else if (undef.checked) { okDims = okCells = false; msgs.push(T("nas.is_defined")); }
      else {
        const okM = +mIn.value === A.length, okP = +pIn.value === B[0].length;
        FT.markInput(mIn, okM); FT.markInput(pIn, okP);
        if (!okM || !okP) { okDims = okCells = false; msgs.push(T("nas.dims_bad")); }
        else if (!grid) okCells = false;
        else {
          const C = la.mul(A, B);
          let bad = 0;
          grid.clearMarks();
          grid.values().forEach((r, i) => r.forEach((v, j) => { const g = v !== null && v.eq(C[i][j]); grid.mark(i, j, g); if (!g) bad++; }));
          if (bad) { okCells = false; msgs.push(T("nas.cells_bad", { cnt: bad })); }
        }
      }
      ui.part(T("nas.s1"), okDims);
      if (defined()) ui.part(T("nas.s2"), okCells);
      feedback(ui.fb, !msgs.length, msgs);
    }

    function hint() {
      const { A, B } = task;
      let txt;
      if (!defined() || undef.checked || +mIn.value !== A.length || +pIn.value !== B[0].length) txt = T("nas.goal_dims", { m: A.length, n: A[0].length, k: B.length, p: B[0].length });
      else {
        const C = la.mul(A, B);
        let pos = null;
        grid.values().forEach((r, i) => r.forEach((v, j) => { if (!pos && (v === null || !v.eq(C[i][j]))) pos = [i, j]; }));
        if (!pos) txt = T("nas.goal_done");
        else {
          const [i, j] = pos;
          const terms = A[i].map((a, k) => `(${numHTML(a)})·(${numHTML(B[k][j])})`).join(" + ");
          txt = T("nas.goal_cell", { c: `c${sub(i + 1)}${sub(j + 1)}`, i: i + 1, j: j + 1, terms });
        }
      }
      ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${txt}</p>`;
      ui.hint.hidden = false;
    }

    function solution() {
      const { A, B } = task;
      ui.sol.innerHTML = "";
      ui.sol.append(h("p", { class: "ft-sec", text: T("common.solution") }));
      if (!defined()) {
        undef.checked = true; build();
        ui.sol.append(h("p", { html: T("nas.sol_undef", { m: A.length, n: A[0].length, k: B.length, p: B[0].length }) }));
      } else {
        undef.checked = false; mIn.value = A.length; pIn.value = B[0].length; build();
        const C = la.mul(A, B);
        grid.set(C);
        ui.sol.append(h("p", { html: T("nas.sol_dims", { m: A.length, n: A[0].length, p: B[0].length }) }),
          h("div", { class: "ft-row" }, h("span", { text: "C =" }), matrixView(C)));
      }
      ui.sol.hidden = false;
      check();
    }

    ui.btn(T("common.check"), check, true);
    ui.btn(T("common.hint"), hint);
    ui.btn(T("common.solution"), solution);
    ui.btn(T("common.new"), fresh);
    fresh();
  });
})();
