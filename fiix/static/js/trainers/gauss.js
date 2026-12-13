/* Тренажёр: Gauss-Jordanova eliminácia.
   Ученик сам пишет augmentovanú maticu, затем каждый шаг: запись операции (R2 - 2R1, R1 <-> R3, R3 * (-1/2),
   можно несколько через запятую) и новую матрицу. Проверка пересчитывает каждый шаг от его собственной
   предыдущей матрицы: ошибка в одном шаге не валит остальные. Подходит любой правильный путь к RREF.
   Подсказка говорит только цель следующего шага, а не операцию. */
(function () {
  "use strict";
  const { T, F, Frac, h, sub, numHTML, matrixView, matrixInput, markInput, feedback, numMatches, rng, newSeed, NUMS, niceMatrix } = window.FT;
  let instance = 0;

  // ---------- линейная алгебра на дробях ----------
  const clone = (M) => M.map((r) => r.slice());

  const STR_HAS = (k) => T(k) !== k;

  function det(A) {
    const M = clone(A), n = M.length;
    let d = F(1);
    for (let c = 0; c < n; c++) {
      let p = c;
      while (p < n && M[p][c].isZero()) p++;
      if (p === n) return F(0);
      if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; d = d.neg(); }
      d = d.mul(M[c][c]);
      for (let i = c + 1; i < n; i++) {
        const k = M[i][c].div(M[c][c]);
        for (let j = c; j < n; j++) M[i][j] = M[i][j].sub(k.mul(M[c][j]));
      }
    }
    return d;
  }

  function applyOps(M, ops) {
    M = clone(M);
    for (const op of ops) {
      if (op.type === "swap") { [M[op.a], M[op.b]] = [M[op.b], M[op.a]]; continue; }
      const row = M[0].map(() => F(0));
      for (const [r, k] of op.coefs) M[r].forEach((v, j) => { row[j] = row[j].add(k.mul(v)); });
      M[op.target] = row;
    }
    return M;
  }

  // ---------- разбор записи: линейные выражения от R1…Rn (и t для ответа) ----------
  function tokenize(s) {
    const out = [];
    const re = /\s*(?:(\d+(?:[.,]\d+)?)|(R\d+)|(t)|([-+*/()]))/gy;
    let m;
    re.lastIndex = 0;
    while (re.lastIndex < s.length) {
      const start = re.lastIndex;
      m = re.exec(s);
      if (!m || re.lastIndex === start) return null;
      if (m[1]) {
        const [a, b = ""] = m[1].replace(",", ".").split(".");
        out.push({ k: "num", v: F(+a * 10 ** b.length + +(b || 0), 10 ** b.length) });
      } else if (m[2]) out.push({ k: "sym", v: m[2] });
      else if (m[3]) out.push({ k: "sym", v: "t" });
      else out.push({ k: m[4] });
    }
    return out;
  }

  /** Выражение -> {c: Frac, s: Map(символ -> коэффициент)} или null. */
  function parseLinear(s) {
    const toks = tokenize(s);
    if (!toks || !toks.length) return null;
    let i = 0;
    const peek = () => toks[i] && toks[i].k;
    const lin = (c, sm) => ({ c, s: sm || new Map() });
    const add = (a, b, sign) => {
      const sm = new Map(a.s);
      for (const [k, v] of b.s) sm.set(k, (sm.get(k) || F(0)).add(v.mul(sign)));
      return lin(a.c.add(b.c.mul(sign)), sm);
    };
    const scale = (a, k) => lin(a.c.mul(k), new Map([...a.s].map(([x, v]) => [x, v.mul(k)])));
    const isConst = (a) => [...a.s.values()].every((v) => v.isZero());
    function expr() {
      let a = term();
      while (a && (peek() === "+" || peek() === "-")) {
        const sign = toks[i++].k === "+" ? 1 : -1;
        const b = term();
        if (!b) return null;
        a = add(a, b, sign);
      }
      return a;
    }
    function term() {
      let sign = 1;
      while (peek() === "+" || peek() === "-") { if (toks[i++].k === "-") sign = -sign; }
      let a = factor();
      if (!a) return null;
      for (;;) {
        const k = peek();
        if (k === "*" || k === "/") {
          i++;
          const b = factor();
          if (!b) return null;
          if (k === "/") {
            if (!isConst(b) || b.c.isZero()) return null;
            a = scale(a, F(1).div(b.c));
          } else a = mul(a, b);
        } else if (k === "num" || k === "sym" || k === "(") {
          const b = factor();
          if (!b) return null;
          a = mul(a, b);
        } else break;
        if (!a) return null;
      }
      return scale(a, F(sign));
    }
    function mul(a, b) {
      if (isConst(a)) return scale(b, a.c);
      if (isConst(b)) return scale(a, b.c);
      return null;
    }
    function factor() {
      const tk = toks[i];
      if (!tk) return null;
      if (tk.k === "num") { i++; return lin(tk.v); }
      if (tk.k === "sym") { i++; return lin(F(0), new Map([[tk.v, F(1)]])); }
      if (tk.k === "(") {
        i++;
        const a = expr();
        if (!a || peek() !== ")") return null;
        i++;
        return a;
      }
      if (tk.k === "-" || tk.k === "+") return term();
      return null;
    }
    const res = expr();
    return res && i === toks.length ? res : null;
  }

  function normalizeOp(s) {
    return s.replace(/[−–—]/g, "-").replace(/[·×∙⋅]/g, "*")
      .replace(/[₀-₉]/g, (d) => "₀₁₂₃₄₅₆₇₈₉".indexOf(d))
      .replace(/\s+/g, "").replace(/r/g, "R")
      .replace(/<->|<=>|↔|⟷|<>/g, "~").replace(/->|=>|→|⟶|⇒/g, ">");
  }

  /** «R2 - 2R1, R3 + R1» -> {ops} или {error}. Строки в ops считаются с 0. */
  function parseOps(raw, n) {
    const s = normalizeOp(raw);
    if (!s) return { error: "empty" };
    const ops = [];
    for (const part of s.split(/[,;&]/)) {
      if (!part) continue;
      if (part.includes("~")) {
        const m = part.match(/^R(\d+)~R(\d+)$/);
        if (!m) return { error: "syntax", part };
        const a = +m[1] - 1, b = +m[2] - 1;
        if (a < 0 || b < 0 || a >= n || b >= n || a === b) return { error: "rows", part };
        ops.push({ type: "swap", a, b });
        continue;
      }
      const sides = part.split(/[>=]/);
      if (sides.length > 2 || sides.some((x) => !x)) return { error: "syntax", part };
      let target = null, exprS = sides[0];
      if (sides.length === 2) {
        const lone = sides.map((x) => /^R\d+$/.test(x));
        if (lone[0] && !lone[1]) { target = sides[0]; exprS = sides[1]; }
        else if (lone[1] && !lone[0]) { target = sides[1]; exprS = sides[0]; }
        else if (lone[0] && lone[1] && sides[0] === sides[1]) { target = sides[0]; exprS = sides[0]; }
        else if (lone[0] && lone[1]) return { error: "target", part };
        else return { error: "syntax", part };
      }
      const lin = parseLinear(exprS);
      if (!lin || !lin.c.isZero() || lin.s.has("t")) return { error: "syntax", part };
      const coefs = new Map();
      for (const [sym, k] of lin.s) {
        const r = +sym.slice(1) - 1;
        if (r < 0 || r >= n) return { error: "rows", part };
        if (!k.isZero()) coefs.set(r, k);
      }
      if (!coefs.size) return { error: "target", part };
      if (target === null) {
        const first = exprS.match(/R(\d+)/);
        target = "R" + first[1];
      }
      const tr = +target.slice(1) - 1;
      if (tr < 0 || tr >= n) return { error: "rows", part };
      if (!coefs.has(tr)) return { error: "target", part };
      ops.push({ type: "comb", target: tr, coefs });
    }
    return ops.length ? { ops } : { error: "empty" };
  }

  // ---------- запись операций и уравнений ----------
  const R = (i) => "R" + sub(i + 1);
  function coefText(k, first) {
    const neg = k.n < 0, a = neg ? k.neg() : k;
    const body = a.isOne() ? "" : a.isInt() ? a.toString() : "(" + a.toString() + ")";
    return first ? (neg ? "−" : "") + body : (neg ? " − " : " + ") + body;
  }
  function opText(op) {
    if (op.type === "swap") return `${R(op.a)} ↔ ${R(op.b)}`;
    const others = [...op.coefs].filter(([r]) => r !== op.target);
    const kt = op.coefs.get(op.target);
    if (!others.length) {
      if (kt.eq(F(-1))) return `−${R(op.target)} → ${R(op.target)}`;
      return `${R(op.target)} · ${kt.n < 0 || !kt.isInt() ? "(" + kt.toString() + ")" : kt.toString()} → ${R(op.target)}`;
    }
    let s = coefText(kt, true) + R(op.target);
    for (const [r, k] of others) s += coefText(k, false) + R(r);
    return `${s} → ${R(op.target)}`;
  }
  const opsText = (ops) => ops.map(opText).join(", ");

  function equationHTML(row, rhs) {
    let s = "";
    row.forEach((k, j) => {
      if (k.isZero()) return;
      const v = `x${sub(j + 1)}`;
      const abs = k.n < 0 ? k.neg() : k;
      const body = (abs.isOne() ? "" : numHTML(abs)) + v;
      s += s ? (k.n < 0 ? " − " : " + ") + body : (k.n < 0 ? "−" : "") + body;
    });
    return `${s || "0"} = ${numHTML(rhs)}`;
  }

  // ---------- генерация ----------
  // úrovne: 1 — 3 × 3, 2 — 4 × 4, 3 — 3 × 3 ľubovoľný typ, 4 — 4 × 4 ľubovoľný typ, 5 — 5 × 5
  const G_LEVELS = { 1: [3, false], 2: [4, false], 3: [3, true], 4: [4, true], 5: [5, false] };
  const NUM_CFG = {
    s: { x: 4, b: 30, d: 12, num: 99, dets: [1, -1, 2, -2] },
    m: { x: 6, b: 120, d: 20, num: 300, dets: [1, -1, 2, -2, 3, -3, 4, -4] },
    l: { x: 9, b: 300, d: 30, num: 999, dets: [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6] },
  };

  /** Väčšie čísla alebo väčší rozmer: matica z FT.niceMatrix, pri type none/many posledný riadok
      je kombinácia dvoch iných (a pri none sa posunie pravá strana). */
  function generateBig(level, R0, nums) {
    const [n, any] = G_LEVELS[level] || G_LEVELS[1], cfg = NUM_CFG[nums] || NUM_CFG.s, [lo, hi] = NUMS[nums] || NUMS.s;
    const kind = any ? R0.pick(["one", "none", "many"]) : "one";
    for (let attempt = 0; attempt < 400; attempt++) {
      const x = Array.from({ length: n }, () => R0.int(-cfg.x, cfg.x));
      if (x.filter((v) => v === 0).length > 1) continue;
      let A = niceMatrix(R0, n, lo, hi, cfg.dets, 60);
      if (!A) continue;
      if (kind !== "one") {
        const [a, c] = R0.shuffle([...Array(n - 1).keys()]).slice(0, 2);
        const p = R0.pick([-2, -1, 1, 2]), q = R0.pick([-2, -1, 1, 2]);
        A[n - 1] = A[a].map((v, j) => p * v + q * A[c][j]);
        if (A[n - 1].some((v) => v < Math.min(lo, -6) || v > Math.max(hi, 6))) continue;
      }
      let b = A.map((r) => r.reduce((s, v, j) => s + v * x[j], 0));
      if (kind === "none") b[n - 1] += R0.pick([-3, -2, -1, 1, 2, 3]);
      if (kind !== "one") { const order = R0.shuffle([...Array(n).keys()]); A = order.map((k) => A[k]); b = order.map((k) => b[k]); }
      if (b.some((v) => Math.abs(v) > cfg.b)) continue;
      const A0 = A.map((r, i) => [...r.map((v) => F(v)), F(b[i])]);
      const log = solveLog(A0, n);
      const last = log.length ? log[log.length - 1].M : A0;
      const rank = last.filter((r) => r.slice(0, n).some((v) => !v.isZero())).length;
      if ((kind === "one") !== (rank === n)) continue;
      if (!log.every((s) => s.M.flat().every((v) => v.d <= cfg.d && Math.abs(v.n) <= cfg.num)) || log.length < 3) continue;
      return { n, kind, A0, log, last };
    }
    throw new Error("generator");
  }

  function generate(level, R0, nums = "s") {
    if (nums !== "s" || !["1", "2", "3"].includes(level)) return generateBig(level, R0, nums);
    const n = level === "2" ? 4 : 3;
    const kind = level === "3" ? R0.pick(["one", "none", "many"]) : "one";
    const ri = () => R0.int(-3, 3);
    for (let attempt = 0; attempt < 5000; attempt++) {
      let A, b;
      const x = Array.from({ length: n }, () => R0.int(-4, 4));
      if (x.every((v) => v === 0)) continue;
      if (kind === "one") {
        A = Array.from({ length: n }, () => Array.from({ length: n }, ri));
        if (A.some((r) => r.filter((v) => v === 0).length > 1)) continue;
        const d = Math.abs(det(A.map((r) => r.map((v) => F(v)))).val());
        if (d === 0 || d > (n === 3 ? 8 : 10)) continue;
        b = A.map((r) => r.reduce((s, v, j) => s + v * x[j], 0));
      } else {
        const r1 = Array.from({ length: n }, ri), r2 = Array.from({ length: n }, ri);
        const p = R0.int(-2, 2), q = R0.pick([-2, -1, 1, 2]);
        const r3 = r1.map((v, j) => p * v + q * r2[j]);
        if (r3.some((v) => Math.abs(v) > 6) || [r1, r2, r3].some((r) => r.filter((v) => v === 0).length > 1)) continue;
        A = [r1, r2, r3];
        b = A.map((r) => r.reduce((s, v, j) => s + v * x[j], 0));
        if (kind === "none") b[2] += R0.pick([-3, -2, -1, 1, 2, 3]);
        const order = R0.shuffle([0, 1, 2]);
        A = order.map((k) => A[k]); b = order.map((k) => b[k]);
      }
      if (b.some((v) => Math.abs(v) > 30)) continue;
      const A0 = A.map((r, i) => [...r.map((v) => F(v)), F(b[i])]);
      const log = solveLog(A0, n);
      const last = log.length ? log[log.length - 1].M : A0;
      // ранг левой части: для none/many ровно n − 1
      const rank = last.filter((r) => r.slice(0, n).some((v) => !v.isZero())).length;
      if ((kind === "one") !== (rank === n)) continue;
      const nice = log.every((s) => s.M.flat().every((v) => v.d <= 12 && Math.abs(v.n) <= 99));
      if (!nice || log.length < 3) continue;
      return { n, kind, A0, log, last };
    }
    throw new Error("generator");
  }

  /** Úloha na inverziu: [A | I]; level 3 — náhodne regulárna alebo singulárna. */
  function generateInvBig(level, R0, nums) {
    const n = level === "2" || level === "4" ? 4 : 3, cfg = NUM_CFG[nums] || NUM_CFG.s, [lo, hi] = NUMS[nums] || NUMS.s;
    const singular = (level === "3" || level === "4") && R0.next() < 0.35;
    const dets = cfg.dets.filter((d) => Math.abs(d) <= (nums === "l" ? 4 : 3));
    for (let attempt = 0; attempt < 400; attempt++) {
      let A = niceMatrix(R0, n, Math.min(lo, -4), Math.max(hi, 4), dets, 60);
      if (!A) continue;
      if (singular) {
        const p = R0.pick([-2, -1, 1, 2]), q = R0.pick([-1, 1]);
        A[n - 1] = A[0].map((v, j) => p * v + q * A[1][j]);
        if (A[n - 1].some((v) => v < Math.min(lo, -6) || v > Math.max(hi, 6))) continue;
        A = R0.shuffle(A);
      }
      const A0 = A.map((r, i) => [...r.map((v) => F(v)), ...Array.from({ length: n }, (_, j) => F(i === j ? 1 : 0))]);
      const log = solveLog(A0, n);
      const last = log.length ? log[log.length - 1].M : A0;
      const rank = last.filter((r) => r.slice(0, n).some((v) => !v.isZero())).length;
      if (singular === (rank === n)) continue;
      if (!log.every((s) => s.M.flat().every((v) => v.d <= cfg.d && Math.abs(v.n) <= cfg.num)) || log.length < 3) continue;
      return { n, kind: singular ? "singular" : "regular", A0, log, last, inv: true };
    }
    throw new Error("generator");
  }

  function generateInv(level, R0, nums = "s") {
    if (nums !== "s" || !["1", "2", "3"].includes(level)) return generateInvBig(level, R0, nums);
    const n = level === "2" ? 4 : 3;
    const singular = level === "3" && R0.next() < 0.35;
    for (let attempt = 0; attempt < 5000; attempt++) {
      let A = Array.from({ length: n }, () => Array.from({ length: n }, () => R0.int(-3, 3)));
      if (A.some((r) => r.filter((v) => v === 0).length > (n === 4 ? 2 : 1))) continue;
      if (singular) { const p = R0.pick([-2, -1, 1, 2]), q = R0.pick([-1, 1]); A[n - 1] = A[0].map((v, j) => p * v + q * A[1][j]); if (A[n - 1].some((v) => Math.abs(v) > 6)) continue; A = R0.shuffle(A); }
      const d = det(A.map((r) => r.map((v) => F(v)))).val();
      if (singular ? d !== 0 : d === 0 || Math.abs(d) > (n === 3 ? 4 : 6)) continue;
      const A0 = A.map((r, i) => [...r.map((v) => F(v)), ...Array.from({ length: n }, (_, j) => F(i === j ? 1 : 0))]);
      const log = solveLog(A0, n);
      const last = log.length ? log[log.length - 1].M : A0;
      const nice = log.every((s) => s.M.flat().every((v) => v.d <= 12 && Math.abs(v.n) <= 60));
      if (!nice || log.length < 3) continue;
      return { n, kind: singular ? "singular" : "regular", A0, log, last, inv: true };
    }
    throw new Error("generator");
  }

  /** Эталонный ход Gauss-Jordana, как пишут на бумаге: шаг = одна или несколько операций с одним опорным рядом. */
  function solveLog(A0, n) {
    let M = clone(A0);
    const log = [];
    const step = (ops, phase) => { M = applyOps(M, ops); log.push({ ops, M, phase }); };
    const pivots = [];
    let r = 0;
    for (let c = 0; c < n && r < n; c++) {
      const nz = [];
      for (let i = r; i < n; i++) if (!M[i][c].isZero()) nz.push(i);
      if (!nz.length) continue;
      const unit = nz.find((i) => M[i][c].n === 1 || M[i][c].n === -1) ;
      const best = M[r][c].isZero() || (Math.abs(M[r][c].n) !== 1 || M[r][c].d !== 1) ? (unit !== undefined && M[unit][c].d === 1 ? unit : nz[0]) : r;
      if (best !== r) step([{ type: "swap", a: r, b: best }], 1);
      const p = M[r][c];
      if (!p.isOne()) step([{ type: "comb", target: r, coefs: new Map([[r, F(1).div(p)]]) }], 1);
      const el = [];
      for (let i = r + 1; i < n; i++) if (!M[i][c].isZero()) el.push({ type: "comb", target: i, coefs: new Map([[i, F(1)], [r, M[i][c].neg()]]) });
      if (el.length) step(el, 1);
      pivots.push([r, c]);
      r++;
    }
    for (let k = pivots.length - 1; k >= 0; k--) {
      const [pr, pc] = pivots[k];
      const el = [];
      for (let i = 0; i < pr; i++) if (!M[i][pc].isZero()) el.push({ type: "comb", target: i, coefs: new Map([[i, F(1)], [pr, M[i][pc].neg()]]) });
      if (el.length) step(el, 2);
    }
    return log;
  }

  /** RREF левой части (правую часть не требуем нормировать: строка 0 0 0 | 5 тоже конец). */
  function isRREF(M, n) {
    let lastPivot = -1, zeroSeen = false;
    for (let i = 0; i < M.length; i++) {
      const c = M[i].slice(0, n).findIndex((v) => !v.isZero());
      if (c === -1) { zeroSeen = true; continue; }
      if (zeroSeen || c <= lastPivot || !M[i][c].isOne()) return false;
      for (let k = 0; k < M.length; k++) if (k !== i && !M[k][c].isZero()) return false;
      lastPivot = c;
    }
    return true;
  }

  /** Цель следующего шага (без самой операции). */
  function nextGoal(M, n) {
    const pos = (i, j) => `(${i + 1}, ${j + 1})`;
    const pivots = [];
    let r = 0;
    for (let c = 0; c < n && r < n; c++) {
      let any = false;
      for (let i = r; i < n; i++) if (!M[i][c].isZero()) any = true;
      if (!any) continue;
      if (M[r][c].isZero()) return T("gauss.goal_swap", { col: c + 1, row: r + 1 });
      if (!M[r][c].isOne()) return T("gauss.goal_one", { pos: pos(r, c) });
      for (let i = r + 1; i < n; i++) if (!M[i][c].isZero()) return T("gauss.goal_below", { pos: pos(i, c) });
      pivots.push([r, c]);
      r++;
    }
    for (let k = pivots.length - 1; k >= 0; k--) {
      const [pr, pc] = pivots[k];
      for (let i = 0; i < pr; i++) if (!M[i][pc].isZero()) return T("gauss.goal_above", { pos: pos(i, pc) });
    }
    return T("gauss.goal_done");
  }

  // ---------- тренажёр ----------
  const factory = (el, opts) => {
    const uid = ++instance;
    const INV = el.dataset.trainer === "inverzna";
    const K = (k) => (INV && STR_HAS("inverzna." + k) ? "inverzna." + k : "gauss." + k);
    const LEVELS = INV ? ["1", "2", "3", "4"] : ["1", "2", "3", "4", "5"];
    let level = LEVELS.includes(opts.level) ? opts.level : "1", nums = FT.numsOf(opts);
    let task, steps, aug, kindInputs, xInputs, hintsUsed, stepList, invIn;
    const cols = () => (task.inv ? 2 * task.n : task.n + 1);
    const tips = [];
    for (let k = 1; STR_HAS(K("tip" + k)) && k < 10; k++) tips.push(T(K("tip" + k)));
    const ui = FT.shell(el, { title: T(K("title")), hint: T(K("hint")), tips });
    ui.settings.append(FT.select(T("common.level"), LEVELS.map((v) => [v, T(K("level" + v))]), level, (v) => { level = v; fresh(); }),
      FT.numsSelect(nums, (v) => { nums = v; fresh(); }));
    ui.btn(T("common.check"), check, true);
    const hintBtn = ui.btn(T("common.hint"), hint);
    ui.btn(T("common.solution"), solve);
    ui.btn(T("common.new"), fresh);

    function fresh() {
      task = INV ? generateInv(level, rng(newSeed()), nums) : generate(level, rng(newSeed()), nums);
      steps = [];
      hintsUsed = 0;
      hintBtn.textContent = T("common.hint");
      ui.fb.hidden = ui.sol.hidden = ui.hint.hidden = true;
      const n = task.n;
      ui.body.innerHTML = "";
      const sys = INV ? h("div", { class: "ft-row" }, h("span", { text: "A = " }), matrixView(task.A0.map((r) => r.slice(0, n))))
        : h("div", { class: "ft-system" }, task.A0.map((r) => h("div", { html: equationHTML(r.slice(0, n), r[n]) })));
      ui.body.append(h("p", { class: "ft-task", text: T(K(level === "3" || level === "4" ? "task_any" : "task")) }), sys);

      aug = matrixInput(n, cols(), { bar: n });
      ui.body.append(h("h4", { class: "ft-sec", text: T(K("s1")) }), h("div", { class: "ft-row" }, aug.el));

      const list = h("ol", { class: "ft-steps" });
      stepList = list;
      const addBtn = h("button", { type: "button", class: "btn btn-small", text: T("gauss.add_step"), onclick: () => addStep(list) });
      const delBtn = h("button", { type: "button", class: "btn btn-small", text: T("gauss.remove_step"), onclick: () => {
        const s = steps.pop();
        if (s) s.li.remove();
      } });
      ui.body.append(h("h4", { class: "ft-sec", text: T("gauss.s2") }), h("p", { class: "ft-help", html: T("gauss.s2_help") }),
        list, h("div", { class: "ft-row" }, addBtn, delBtn));

      if (INV) {
        const radiosI = h("div", { class: "ft-radios" });
        kindInputs = {};
        for (const k of ["regular", "singular"]) {
          const inp = h("input", { type: "radio", name: `gauss-kind-${uid}`, value: k, onchange: syncKind });
          kindInputs[k] = inp;
          radiosI.append(h("label", { class: "ft-radio" }, inp, " ", T("inverzna.kind_" + k)));
        }
        invIn = matrixInput(n, n);
        ui.body.append(h("h4", { class: "ft-sec", text: T("inverzna.s3") }), radiosI,
          h("div", { class: "ft-row" }, h("span", { html: "A<sup>−1</sup> =" }), invIn.el));
        syncKind();
        return;
      }
      const radios = h("div", { class: "ft-radios" });
      kindInputs = {};
      for (const k of ["one", "none", "many"]) {
        const inp = h("input", { type: "radio", name: `gauss-kind-${uid}`, value: k, onchange: syncKind });
        kindInputs[k] = inp;
        radios.append(h("label", { class: "ft-radio" }, inp, " ", T("gauss.kind_" + k)));
      }
      xInputs = [];
      const xs = h("div", { class: "ft-xs" });
      for (let j = 0; j < n; j++) {
        const inp = h("input", { class: "ft-in", type: "text", autocomplete: "off", spellcheck: "false", "aria-label": "x" + (j + 1) });
        inp.addEventListener("input", () => inp.classList.remove("is-ok", "is-bad"));
        xInputs.push(inp);
        xs.append(h("label", { class: "ft-x" }, h("span", { text: `x${sub(j + 1)} =` }), inp));
      }
      ui.body.append(h("h4", { class: "ft-sec", text: T("gauss.s3") }), radios, xs,
        h("p", { class: "ft-help", html: T("gauss.param_help") }));
      syncKind();
    }

    function syncKind() {
      const k = Object.keys(kindInputs).find((key) => kindInputs[key].checked);
      if (INV) { invIn.cells.flat().forEach((c) => { c.disabled = k === "singular"; }); return; }
      xInputs.forEach((inp) => { inp.disabled = k === "none"; });
    }

    function lastValues() {
      return steps.length ? steps[steps.length - 1].mi.get() : aug.get();
    }

    function addStep(list, focus = true) {
      const n = task.n;
      const k = steps.length + 1;
      const mi = matrixInput(n, cols(), { bar: n });
      mi.set(lastValues());
      const op = h("input", { class: "ft-op", type: "text", autocomplete: "off", spellcheck: "false",
        placeholder: T("gauss.op_placeholder"), "aria-label": T("gauss.op_label", { k }) });
      op.addEventListener("input", () => op.classList.remove("is-ok", "is-bad"));
      const badge = h("span", { class: "ft-badge" });
      const li = h("li", { class: "ft-step" }, h("div", { class: "ft-step-op" }, h("span", { class: "ft-step-no", text: `${k}.` }), op, badge),
        h("div", { class: "ft-step-mx" }, h("span", { class: "ft-arrow", text: "→" }), mi.el));
      steps.push({ op, mi, badge, li });
      list.append(li);
      if (focus) op.focus();
    }

    const hasNull = (M) => M.some((r) => r.some((v) => v === null));

    function check() {
      const n = task.n, msgs = [];
      let ok = true;
      // 1. augmentovaná matica
      aug.clearMarks();
      let bad = 0;
      const av = aug.values();
      av.forEach((r, i) => r.forEach((v, j) => {
        const good = v !== null && v.eq(task.A0[i][j]);
        aug.mark(i, j, good);
        if (!good) bad++;
      }));
      if (bad) { ok = false; msgs.push(T("gauss.aug_bad", { cnt: bad })); }
      ui.part(T(K("s1")), !bad);
      // 2. kroky
      let prev = av, chain = !hasNull(av);
      let stepsOk = !bad;
      steps.forEach((s, idx) => {
        const k = idx + 1;
        s.mi.clearMarks();
        s.badge.textContent = "";
        s.badge.className = "ft-badge";
        const cur = s.mi.values();
        const nulls = [];
        cur.forEach((r, i) => r.forEach((v, j) => { if (v === null) nulls.push([i, j]); }));
        const parsed = parseOps(s.op.value, n);
        let good = true;
        if (parsed.error) {
          good = false;
          markInput(s.op, false);
          msgs.push(parsed.error === "empty" ? T("gauss.op_missing", { k })
            : parsed.error === "target" ? T("gauss.op_target", { k, op: FT.esc(s.op.value.trim()) })
            : parsed.error === "rows" ? T("gauss.op_rows", { k, op: FT.esc(s.op.value.trim()) })
            : T("gauss.op_syntax", { k, op: FT.esc(s.op.value.trim()) }));
        } else markInput(s.op, true);
        if (nulls.length) {
          good = false;
          nulls.forEach(([i, j]) => s.mi.mark(i, j, false));
          msgs.push(T("gauss.step_empty", { k }));
        }
        if (!parsed.error && !nulls.length && chain) {
          const exp = applyOps(prev, parsed.ops);
          let cnt = 0;
          cur.forEach((r, i) => r.forEach((v, j) => { const g = v.eq(exp[i][j]); s.mi.mark(i, j, g); if (!g) cnt++; }));
          if (cnt) { good = false; msgs.push(T("gauss.step_bad", { k, op: opsText(parsed.ops), cnt })); }
        }
        if (!chain) { s.badge.textContent = "–"; s.badge.title = T("gauss.not_rated"); }
        else { s.badge.textContent = good ? "✓" : "✗"; s.badge.classList.add(good ? "is-ok" : "is-bad"); }
        if (!good) { ok = false; stepsOk = false; }
        chain = !nulls.length;
        prev = cur;
      });
      if (!steps.length) { ok = false; msgs.push(T("gauss.no_steps")); }
      else if (stepsOk && !isRREF(prev, n)) { ok = false; msgs.push(T("gauss.not_rref")); }
      ui.part(T("gauss.s2"), steps.length && stepsOk && isRREF(prev, n));
      // 3. výsledok
      const kind = Object.keys(kindInputs).find((key) => kindInputs[key].checked);
      const m3 = msgs.length;
      const s3 = T(INV ? "inverzna.s3" : "gauss.s3");
      if (INV) {
        invIn.clearMarks();
        if (!kind) { ok = false; msgs.push(T("inverzna.kind_missing")); }
        else if (kind !== task.kind) { ok = false; msgs.push(T("inverzna.kind_bad")); }
        else if (kind === "regular") {
          let cnt = 0;
          invIn.values().forEach((r, i) => r.forEach((v, j) => { const g = v !== null && v.eq(task.last[i][n + j]); invIn.mark(i, j, g); if (!g) cnt++; }));
          if (cnt) { ok = false; msgs.push(T("inverzna.inv_bad", { cnt })); }
        }
        ui.part(s3, msgs.length === m3);
        feedback(ui.fb, ok, msgs);
        return ok;
      }
      xInputs.forEach((inp) => inp.classList.remove("is-ok", "is-bad"));
      if (!kind) { ok = false; msgs.push(T("gauss.kind_missing")); }
      else if (kind !== task.kind) { ok = false; msgs.push(T("gauss.kind_bad")); }
      else if (kind === "one") {
        const sol = task.last.map((r) => r[n]);
        xInputs.forEach((inp, j) => {
          const g = numMatches(inp.value, sol[j]);
          markInput(inp, g);
          if (!g) { ok = false; msgs.push(T("gauss.x_bad", { x: `x${sub(j + 1)}` })); }
        });
      } else if (kind === "many") {
        const lins = xInputs.map((inp) => parseLinear(normalizeOp(inp.value).replace(/R/g, "r").replace(/T/g, "t")));
        const valid = lins.every((l) => l && [...l.s.keys()].every((k) => k === "t"));
        let good = valid;
        if (valid) {
          const c = lins.map((l) => l.c), d = lins.map((l) => l.s.get("t") || F(0));
          const A = task.A0;
          good = d.some((v) => !v.isZero()) && A.every((r) => {
            const lhs0 = r.slice(0, n).reduce((s, a, j) => s.add(a.mul(c[j])), F(0));
            const lhsD = r.slice(0, n).reduce((s, a, j) => s.add(a.mul(d[j])), F(0));
            return lhs0.eq(r[n]) && lhsD.isZero();
          });
        }
        xInputs.forEach((inp) => markInput(inp, good));
        if (!good) { ok = false; msgs.push(valid ? T("gauss.param_bad") : T("gauss.param_syntax")); }
      }
      ui.part(s3, msgs.length === m3);
      feedback(ui.fb, ok, msgs);
      return ok;
    }

    function hint() {
      const n = task.n;
      const M = steps.length ? steps[steps.length - 1].mi.values() : aug.values();
      ui.hint.hidden = false;
      hintsUsed++;
      hintBtn.textContent = `${T("common.hint")} (${hintsUsed})`;
      if (hasNull(M)) { ui.hint.innerHTML = T("gauss.goal_fill"); return; }
      ui.hint.innerHTML = `${nextGoal(M, n)} <span class="ft-muted">${T("gauss.goal_note")}</span>`;
    }

    function solve() {
      const n = task.n;
      aug.set(task.A0);
      steps.forEach((s) => s.li.remove());
      steps = [];
      for (const s of task.log) {
        addStep(stepList, false);
        const st = steps[steps.length - 1];
        st.op.value = opsText(s.ops);
        st.mi.set(s.M);
      }
      kindInputs[task.kind].checked = true;
      syncKind();
      const last = task.last;
      const out = [h("h4", { class: "ft-sec", text: T("gauss.sol_title") })];
      if (INV) {
        const chainI = h("div", { class: "ft-chain" }, matrixView(task.A0, { bar: n }));
        for (const s of task.log) chainI.append(h("div", { class: "ft-link" }, h("span", { class: "ft-op-text", text: opsText(s.ops) }), h("span", { class: "ft-arrow", text: "→" }), matrixView(s.M, { bar: n })));
        out.push(chainI);
        if (task.kind === "regular") {
          const Ainv = last.map((r) => r.slice(n));
          invIn.set(Ainv);
          out.push(h("p", { html: T("inverzna.sol_regular") }), h("div", { class: "ft-row" }, h("span", { html: "A<sup>−1</sup> =" }), matrixView(Ainv)));
        } else out.push(h("p", { html: T("inverzna.sol_singular") }));
        ui.sol.innerHTML = "";
        ui.sol.append(...out);
        ui.sol.hidden = false;
        check();
        return;
      }
      const chain = h("div", { class: "ft-chain" }, matrixView(task.A0, { bar: n }));
      let phase = 0;
      for (const s of task.log) {
        if (s.phase !== phase) {
          phase = s.phase;
          chain.append(h("p", { class: "ft-phase", text: T(phase === 1 ? "gauss.sol_phase1" : "gauss.sol_phase2") }));
        }
        chain.append(h("div", { class: "ft-link" }, h("span", { class: "ft-op-text", text: opsText(s.ops) }), h("span", { class: "ft-arrow", text: "→" }),
          matrixView(s.M, { bar: n })));
      }
      out.push(chain);
      if (task.kind === "one") {
        const sol = last.map((r) => r[n]);
        xInputs.forEach((inp, j) => { inp.value = sol[j].plain(); });
        out.push(h("p", { html: T("gauss.sol_one", { k: "{[" + sol.map(numHTML).join(", ") + "]}" }) }));
        const lines = task.A0.map((r) => {
          const terms = r.slice(0, n).map((a, j) => `${numHTML(a)}·(${numHTML(sol[j])})`).join(" + ");
          return `${terms} = ${numHTML(r[n])} ✓`;
        });
        out.push(h("p", { class: "ft-sec-sm", text: T("gauss.sol_check") }), h("div", { class: "ft-calc" }, lines.map((l) => h("div", { html: l }))));
      } else if (task.kind === "none") {
        xInputs.forEach((inp) => { inp.value = ""; });
        out.push(h("p", { html: T("gauss.sol_none") }));
      } else {
        // свободная переменная — столбец без ведущей единицы
        const pivotCols = last.map((r) => r.slice(0, n).findIndex((v) => !v.isZero()));
        const free = [...Array(n).keys()].find((c) => !pivotCols.includes(c));
        const exprs = [];
        for (let j = 0; j < n; j++) {
          if (j === free) { exprs.push("t"); continue; }
          const r = last[pivotCols.indexOf(j)];
          const c = r[n], d = r[free].neg();
          let s = c.isZero() ? "" : c.plain();
          if (!d.isZero()) {
            const a = d.n < 0 ? d.neg() : d;
            const body = (a.isOne() ? "" : a.isInt() ? a.plain() : "(" + a.plain() + ")") + "t";
            s += s ? (d.n < 0 ? " - " : " + ") + body : (d.n < 0 ? "-" : "") + body;
          }
          exprs.push(s || "0");
        }
        xInputs.forEach((inp, j) => { inp.value = exprs[j]; });
        out.push(h("p", { html: T("gauss.sol_many", { x: `x${sub(free + 1)}` }) }),
          h("div", { class: "ft-calc" }, exprs.map((e, j) => h("div", { text: `x${sub(j + 1)} = ${e.replace(/-/g, "−")}` })), h("div", { text: "t ∈ ℝ" })));
      }
      ui.sol.innerHTML = "";
      ui.sol.append(...out);
      ui.sol.hidden = false;
      check();
    }

    fresh();
  };
  FT.gen = Object.assign(FT.gen || {}, { gauss: generate, inverzna: generateInv });
  FT.register("gauss", factory);
  FT.register("inverzna", factory);

  // для тестов в консоли
  window.FT.gauss = { parseOps, parseLinear, applyOps, isRREF, solveLog, generate, generateInv, det, opText };
})();
