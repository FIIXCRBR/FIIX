/* FIIX: ядро тренажёров (window.FT).
   Тренажёр объявляется в уроке строкой `::: trainer <имя> [k=v]` → <div class="trainer" data-trainer="имя">.
   Файл <имя>.js вызывает FT.register(имя, (el, opts) => {...}); после загрузки страницы ядро монтирует все.
   Тексты берутся из <script id="trainer-i18n"> (i18n/trainers.<lang>.yaml), цвета только из переменных тем. */
(function () {
  "use strict";

  // ---------- тексты ----------
  let STR = {};
  try { STR = JSON.parse(document.getElementById("trainer-i18n").textContent); } catch (e) { STR = {}; }
  function T(key, vars) {
    let s = STR[key];
    if (s === undefined) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }

  // ---------- точные дроби ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
  class Frac {
    constructor(n, d = 1) {
      if (d === 0) throw new Error("division by zero");
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d);
      this.n = n / g; this.d = d / g;
      if (Object.is(this.n, -0)) this.n = 0;
    }
    static of(x) { return x instanceof Frac ? x : new Frac(x, 1); }
    add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
    div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
    neg() { return new Frac(-this.n, this.d); }
    isZero() { return this.n === 0; }
    isOne() { return this.n === 1 && this.d === 1; }
    isInt() { return this.d === 1; }
    eq(o) { o = Frac.of(o); return this.n === o.n && this.d === o.d; }
    val() { return this.n / this.d; }
    toString() { return (this.n < 0 ? "−" : "") + Math.abs(this.n) + (this.d === 1 ? "" : "/" + this.d); }
    /** Для полей ввода: обычный минус, чтобы ученик мог редактировать. */
    plain() { return this.n + (this.d === 1 ? "" : "/" + this.d); }
  }
  const F = (n, d) => new Frac(n, d);

  /** Число из поля: 3, −2, 3/2, -3/2, 1,5, 1.5, (−1/2), +4. null — не число. */
  function parseNum(raw) {
    if (raw === null || raw === undefined) return null;
    let s = String(raw).trim().replace(/[−–—]/g, "-").replace(/\s+/g, "");
    while (/^\(.*\)$/.test(s)) s = s.slice(1, -1);
    if (!s) return null;
    let m = s.match(/^([+-]?)(\d+)\/(\d+)$/);
    if (m) return +m[3] === 0 ? null : F((m[1] === "-" ? -1 : 1) * +m[2], +m[3]);
    m = s.match(/^([+-]?)\(?([+-]?)(\d+)\)?\/\(?([+-]?)(\d+)\)?$/);
    if (m) {
      const sign = [m[1], m[2], m[4]].filter((x) => x === "-").length % 2 ? -1 : 1;
      return +m[5] === 0 ? null : F(sign * +m[3], +m[5]);
    }
    m = s.replace(",", ".").match(/^([+-]?)(\d*)(?:\.(\d+))?$/);
    if (m && (m[2] || m[3])) {
      const dec = m[3] || "";
      const f = F(+(m[2] || 0) * 10 ** dec.length + +(dec || 0), 10 ** dec.length);
      f.decimals = dec.length;
      return m[1] === "-" ? Object.assign(f.neg(), { decimals: dec.length }) : f;
    }
    return null;
  }

  /** Совпадает ли введённое с точным значением. Десятичная запись с ≥ 2 знаками засчитывается
      как округление (1/3 ≈ 0,33), точная дробь — только точно. */
  function numMatches(raw, exact) {
    const v = parseNum(raw);
    if (!v) return false;
    if (v.eq(exact)) return true;
    return (v.decimals || 0) >= 2 && Math.abs(v.val() - exact.val()) <= 0.6 * 10 ** -v.decimals + 1e-12;
  }

  // ---------- случайные числа (с seed, чтобы пример можно было повторить) ----------
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      shuffle(arr) { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; },
    };
  }
  const newSeed = () => Math.floor(Math.random() * 2 ** 31);

  // ---------- DOM ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sub = (i) => String(i).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);

  /** Число для показа: целое или дробь «столбиком». */
  function numHTML(f) {
    f = Frac.of(f);
    if (f.d === 1) return f.toString();
    return (f.n < 0 ? "−" : "") + `<span class="fr"><span>${Math.abs(f.n)}</span><span>${f.d}</span></span>`;
  }

  /** Матрица только для чтения. opts.bar — индекс столбца с чертой, opts.cls(i, j) — класс ячейки. */
  function matrixView(M, opts = {}) {
    const cols = M[0].length;
    const el = h("span", { class: "mx ft-mx", style: `--mx-cols:${cols}` });
    M.forEach((row, i) => row.forEach((v, j) => {
      const cls = ["mx-c"];
      if (opts.bar === j) cls.push("mx-bar");
      const extra = opts.cls && opts.cls(i, j);
      if (extra) cls.push(extra);
      el.append(h("span", { class: cls.join(" "), html: v instanceof Frac ? numHTML(v) : esc(v) }));
    }));
    return el;
  }

  /** Сетка полей для матрицы. Enter переходит к следующему полю. */
  function matrixInput(rows, cols, opts = {}) {
    const el = h("span", { class: "mx ft-mxin", style: `--mx-cols:${cols}` });
    const cells = [];
    for (let i = 0; i < rows; i++) {
      cells.push([]);
      for (let j = 0; j < cols; j++) {
        const inp = h("input", {
          class: "ft-cell" + (opts.bar === j ? " mx-bar" : ""), type: "text", inputmode: "text", autocomplete: "off",
          spellcheck: "false", "aria-label": T("common.cell", { i: i + 1, j: j + 1 }),
        });
        inp.addEventListener("keydown", (e) => {
          const flat = cells.flat();
          const k = flat.indexOf(inp);
          let to = null;
          if (e.key === "Enter") to = k + 1;
          else if (e.key === "ArrowDown") to = k + cols;
          else if (e.key === "ArrowUp") to = k - cols;
          if (to !== null) { e.preventDefault(); if (flat[to]) { flat[to].focus(); flat[to].select(); } }
        });
        inp.addEventListener("input", () => inp.classList.remove("is-ok", "is-bad"));
        cells[i].push(inp);
        el.append(inp);
      }
    }
    return {
      el, cells, rows, cols,
      get: () => cells.map((r) => r.map((c) => c.value)),
      set(M) { M.forEach((r, i) => r.forEach((v, j) => { cells[i][j].value = v instanceof Frac ? v.plain() : v; })); },
      clearMarks() { cells.flat().forEach((c) => c.classList.remove("is-ok", "is-bad")); },
      mark(i, j, ok) { cells[i][j].classList.toggle("is-ok", ok); cells[i][j].classList.toggle("is-bad", !ok); },
      /** Числа из полей; null там, где не число. */
      values: () => cells.map((r) => r.map((c) => parseNum(c.value))),
    };
  }

  function markInput(inp, ok) { inp.classList.toggle("is-ok", ok); inp.classList.toggle("is-bad", !ok); }

  /** Блок обратной связи: зелёный «всё верно» или красный список. */
  function feedback(box, ok, msgs, okText) {
    box.innerHTML = "";
    box.className = "ft-fb " + (ok ? "is-ok" : "is-bad");
    box.append(h("p", { class: "ft-fb-head", text: ok ? (okText || T("common.all_ok")) : T("common.fix") }));
    if (!ok && msgs.length) box.append(h("ul", {}, [...new Set(msgs)].map((m) => h("li", { html: m }))));
    box.hidden = false;
  }

  /** Карточка тренажёра: заголовок, советы, настройки, тело, кнопки, обратная связь, решение. */
  function shell(el, o) {
    el.innerHTML = "";
    el.classList.add("ft");
    const head = h("div", { class: "ft-head" },
      h("p", { class: "ft-kicker", text: T("common.trainer") }),
      h("h3", { class: "ft-title", text: o.title }),
      o.hint ? h("p", { class: "ft-hint", html: o.hint }) : null);
    const tips = o.tips && o.tips.length
      ? h("details", { class: "ft-tips" }, h("summary", { text: T("common.tips") }), h("ul", {}, o.tips.map((t) => h("li", { html: t }))))
      : null;
    const settings = h("div", { class: "ft-settings" });
    const body = h("div", { class: "ft-body" });
    const actions = h("div", { class: "ft-actions" });
    const fb = h("div", { class: "ft-fb", hidden: true, "aria-live": "polite" });
    const hint = h("div", { class: "ft-hintbox", hidden: true, "aria-live": "polite" });
    const sol = h("div", { class: "ft-sol", hidden: true });
    el.append(head, settings, tips || "", body, actions, hint, fb, sol);
    // Písomka: kontrola a riešenie sa volajú zvonka, časti úlohy sa hodnotia zvlášť (ui.part).
    const ui = { el, settings, body, actions, fb, hint, sol, parts: new Map() };
    ui.btn = (label, fn, primary) => {
      const b = h("button", { type: "button", class: "btn btn-small" + (primary ? " btn-primary" : ""), text: label, onclick: fn });
      actions.append(b);
      if (primary) ui.checkFn = fn;
      if (label === T("common.solution")) ui.solveFn = fn;
      return b;
    };
    /** Výsledok časti pri kontrole: časť je správna, len ak sú správne všetky jej záznamy. */
    ui.part = (label, ok) => { ui.parts.set(label, (ui.parts.has(label) ? ui.parts.get(label) : true) && !!ok); };
    el.ftUi = ui;
    return ui;
  }

  function select(label, options, value, onchange) {
    const sel = h("select", { class: "ft-select", onchange: (e) => onchange(e.target.value) },
      options.map(([v, text]) => h("option", { value: v, selected: String(v) === String(value), text })));
    return h("label", { class: "ft-field" }, h("span", { text: label }), sel);
  }


  // ---------- lineárna algebra na zlomkoch (pre tréneri algebry) ----------
  const la = {
    fromInt: (M) => M.map((r) => r.map((v) => Frac.of(v))),
    I: (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => F(i === j ? 1 : 0))),
    mul(A, B) {
      return A.map((r) => B[0].map((_, j) => r.reduce((s, a, k) => s.add(a.mul(B[k][j])), F(0))));
    },
    minor: (A, i, j) => A.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j)),
    det(A) {
      const n = A.length;
      if (n === 1) return A[0][0];
      if (n === 2) return A[0][0].mul(A[1][1]).sub(A[0][1].mul(A[1][0]));
      let s = F(0);
      for (let j = 0; j < n; j++) {
        if (A[0][j].isZero()) continue;
        const t = A[0][j].mul(la.det(la.minor(A, 0, j)));
        s = j % 2 ? s.sub(t) : s.add(t);
      }
      return s;
    },
    inv(A) {
      const n = A.length, M = A.map((r, i) => [...r, ...la.I(n)[i]]);
      for (let c = 0; c < n; c++) {
        const p = M.findIndex((r, i) => i >= c && !r[c].isZero());
        if (p < 0) return null;
        [M[c], M[p]] = [M[p], M[c]];
        const k = M[c][c];
        M[c] = M[c].map((v) => v.div(k));
        for (let i = 0; i < n; i++) if (i !== c && !M[i][c].isZero()) { const f = M[i][c]; M[i] = M[i].map((v, j) => v.sub(f.mul(M[c][j]))); }
      }
      return M.map((r) => r.slice(n));
    },
    eqM: (A, B) => A.length === B.length && A.every((r, i) => r.length === B[i].length && r.every((v, j) => v !== null && B[i][j] !== null && v.eq(B[i][j]))),
    hasNull: (M) => M.some((r) => r.some((v) => v === null)),
  };

  // ---------- veľkosť čísel v generátoroch: s (ako v materiáloch), m (−10…10), l (−20…30) ----------
  const NUMS = { s: [-3, 3], m: [-10, 10], l: [-20, 30] };
  const numsOf = (opts) => (opts && NUMS[opts.nums] ? opts.nums : "s");
  const numsSelect = (value, onchange) => select(T("common.nums"),
    [["s", T("common.nums_s")], ["m", T("common.nums_m")], ["l", T("common.nums_l")]], value, onchange);

  /** Celočíselná matica n×n s prvkami v [lo, hi] a determinantom z `dets`: P·L₁·U·L₂·Q
      (L₁, L₂ dolné s jednotkami, U horná s diagonálou d₁…dₙ, P a Q permutácie). Inverzia aj riešenie
      sústavy potom majú len malé menovatele. Vracia pole čísel alebo null. */
  function niceMatrix(R, n, lo, hi, dets, tries = 3000) {
    const k = Math.max(1, Math.round(Math.sqrt(Math.max(-lo, hi) / n)));
    const big = Math.max(-lo, hi) / 2;
    for (let t = 0; t < tries; t++) {
      const d = R.pick(dets);
      const diag = Array(n).fill(1);
      // determinant rozložíme na diagonálu (napr. −6 = 2 · (−3))
      let rest = Math.abs(d);
      for (const p of [2, 3, 5, 7]) while (rest % p === 0) { diag[R.int(0, n - 1)] *= p; rest /= p; }
      if (rest !== 1) diag[0] *= rest;
      if (d < 0) diag[R.int(0, n - 1)] *= -1;
      const tri = (lower) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) =>
        (i === j ? 1 : (lower ? i > j : i < j) ? R.int(-k, k) : 0)));
      const L1 = tri(true), L2 = tri(true), U = tri(false);
      U.forEach((r, i) => { r[i] = diag[i]; });
      const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, a, q) => s + a * B[q][j], 0)));
      let A = mul(mul(L1, U), L2);
      const rows = R.shuffle([...Array(n).keys()]), cols = R.shuffle([...Array(n).keys()]);
      A = rows.map((i) => cols.map((j) => A[i][j]));
      const flat = A.flat();
      if (flat.some((v) => v < lo || v > hi)) continue;
      if (flat.filter((v) => v === 0).length > Math.floor(n / 2)) continue;
      if (hi > 3 && flat.filter((v) => Math.abs(v) >= big).length < n - 1) continue;
      return A;
    }
    return null;
  }

  // ---------- регистрация и монтирование ----------
  const registry = {};
  function register(name, factory) { registry[name] = factory; }
  function mount(root = document) {
    root.querySelectorAll(".trainer[data-trainer]").forEach((el) => {
      if (el.dataset.mounted) return;
      const factory = registry[el.dataset.trainer];
      if (!factory) return;
      const opts = {};
      for (const [k, v] of Object.entries(el.dataset)) if (k.startsWith("opt")) opts[k.slice(3).toLowerCase()] = v;
      el.dataset.mounted = "1";
      try { factory(el, opts); } catch (e) { el.textContent = "Error: " + e.message; console.error(e); }
    });
  }
  document.addEventListener("DOMContentLoaded", () => mount());

  window.FT = { la, T, Frac, F, gcd, parseNum, numMatches, rng, newSeed, h, esc, sub, numHTML, matrixView, matrixInput,
    markInput, feedback, shell, select, register, mount, NUMS, numsOf, numsSelect, niceMatrix };
})();
