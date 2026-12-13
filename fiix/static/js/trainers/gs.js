/* FIIX: тренажёр Gale–Shapley (стабильное párovanie) по варианту из материала:
   - navrhujúci po kolách (BEH) navrhujú prvému ešte neškrtnutému partnerovi zo zoznamu;
   - prijímajúci odmietne neakceptovateľných; ak je najlepší z kandidátov zároveň najlepší
     ešte dostupný v jeho zozname → accept (pár odchádza), inak maybe; ostatní reject;
   - nerovnaký počet → duch G (nikoho nechce, nikto ho nechce); kto nemá komu navrhnúť → single;
   - cena párovania = Σ (poradie partnera v zozname navrhujúceho + v zozname prijímajúceho).
   Kontrola prehráva algoritmus na vlastných krokoch študenta (každý BEH sa hodnotí od jeho stavu). */
(function () {
  "use strict";
  const { T, h, rng, newSeed, shell, select, feedback } = window.FT;
  const SINGLE = "-";

  // ---------- алгоритм ----------
  function initState(task) {
    const st = { crossed: {}, held: {}, done: {}, single: new Set() };
    task.P.forEach((p) => { st.crossed[p] = new Set(); st.held[p] = null; });
    return st;
  }
  const removedR = (st) => new Set(Object.values(st.done));
  const isFree = (st, p) => !(p in st.done) && !st.single.has(p) && !st.held[p];
  const finished = (task, st) => !task.P.some((p) => isFree(st, p));

  // "ešte dostupný" pre r: navrhujúci, ktorý nie je hotový ani single a r ešte nemá škrtnutú
  function available(task, st, r, q) {
    if (q in st.done || st.single.has(q)) return false;
    return task.pp[q].includes(r) && !st.crossed[q].has(r);
  }

  /** Jeden BEH zo stavu st: riadok pre každého navrhujúceho. */
  function round(task, st) {
    const gone = removedR(st), rows = {}, at = {};
    for (const p of task.P) {
      if (p in st.done) { rows[p] = { lock: "done", r: st.done[p] }; continue; }
      if (st.single.has(p)) { rows[p] = { lock: "single" }; continue; }
      let r = st.held[p];
      if (!r) r = task.pp[p].find((x) => !st.crossed[p].has(x) && !gone.has(x)) || null;
      if (!r) { rows[p] = { to: SINGLE, st: "" }; continue; }
      rows[p] = { to: r, st: "", isNew: !st.held[p] };
      (at[r] = at[r] || []).push(p);
    }
    const why = {};
    for (const [r, cands] of Object.entries(at)) {
      const ok = cands.filter((q) => task.rp[r].includes(q));
      cands.filter((q) => !ok.includes(q)).forEach((q) => { rows[q].st = "reject"; rows[q].unacc = true; });
      if (!ok.length) { why[r] = { cands, best: null }; continue; }
      const rank = (q) => task.rp[r].indexOf(q);
      const best = ok.reduce((a, b) => (rank(b) < rank(a) ? b : a));
      const top = task.rp[r].find((q) => available(task, st, r, q));
      ok.forEach((q) => { rows[q].st = q === best ? (best === top ? "accept" : "maybe") : "reject"; });
      why[r] = { cands, best, top };
    }
    return { rows, why };
  }

  function apply(task, st, rows) {
    const n = { crossed: {}, held: { ...st.held }, done: { ...st.done }, single: new Set(st.single) };
    task.P.forEach((p) => { n.crossed[p] = new Set(st.crossed[p]); });
    for (const p of task.P) {
      const row = rows[p];
      if (!row || row.lock) continue;
      if (row.to === SINGLE) { n.single.add(p); n.held[p] = null; continue; }
      if (!row.to) continue;
      if (row.st === "reject") { n.crossed[p].add(row.to); n.held[p] = null; }
      else if (row.st === "maybe") n.held[p] = row.to;
      else if (row.st === "accept") { n.done[p] = row.to; n.held[p] = null; }
    }
    return n;
  }

  function solve(task) {
    let st = initState(task);
    const rounds = [];
    while (!finished(task, st) && rounds.length < 40) {
      const r = round(task, st);
      rounds.push(r);
      st = apply(task, st, r.rows);
    }
    const pairs = {};
    task.P.forEach((p) => { const r = st.done[p] || st.held[p]; if (r) pairs[p] = r; });
    const matchedR = new Set(Object.values(pairs));
    const singles = [...task.P.filter((p) => !pairs[p]), ...task.R.filter((r) => !matchedR.has(r))];
    const parts = Object.entries(pairs).map(([p, r]) => [p, r, task.pp[p].indexOf(r) + 1, task.rp[r].indexOf(p) + 1]);
    const cost = parts.reduce((s, x) => s + x[2] + x[3], 0);
    return { rounds, pairs, singles, parts, cost };
  }

  // ---------- задания ----------
  // vzory z materiálu (s. 7–10)
  const PRESETS = {
    vzor1: {
      men: { A: "PRST", B: "RPST", C: "TPSR", D: "TSRP", E: "RSTP" },
      women: { P: "BACDE", R: "CBEDA", S: "ABCDE", T: "ECDAB" },
      side: "m",
    },
    vzor2: {
      women: { A: "TRSW", B: "WRT", C: "WRTS", D: "SRT" },
      men: { R: "ABCD", S: "AB", T: "CDAB", W: "CBA" },
      side: "w",
    },
  };

  function makeTask(men, women, side) {
    const split = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split("")]));
    const M = split(men), W = split(women);
    const [pp, rp] = side === "w" ? [W, M] : [M, W];
    return { side, pp, rp, P: Object.keys(pp), R: Object.keys(rp) };
  }

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function generate(level, side, rnd) {
    for (let tries = 0; tries < 500; tries++) {
      let nm = 4, nw = 4;
      if (level === 4) { nm = nw = 6; if (rnd() < 0.5) { if (rnd() < 0.5) nm = 5; else nw = 5; } }
      else if (level >= 2) { if (rnd() < 0.5) nm = 5; else nw = 5; }
      const men = "ABCDEF".slice(0, nm).split(""), women = "PRSTUV".slice(0, nw).split("");
      const list = (others) => {
        let l = shuffle(others.slice(), rnd);
        if (level >= 3) { const drop = Math.floor(rnd() * 3); l = l.slice(0, Math.max(2, l.length - drop)); }
        return l.join("");
      };
      const M = Object.fromEntries(men.map((m) => [m, list(women)]));
      const W = Object.fromEntries(women.map((w) => [w, list(men)]));
      const task = makeTask(M, W, side);
      const s = solve(task);
      const sts = s.rounds.flatMap((r) => Object.values(r.rows).map((x) => x.st));
      if (s.rounds.length < (level === 4 ? 5 : 3) || s.rounds.length > (level === 4 ? 12 : 8)) continue;
      if (!sts.includes("accept") || !sts.includes("reject")) continue;
      if (level >= 3 && !s.rounds.some((r) => Object.values(r.rows).some((x) => x.unacc))) continue;
      return task;
    }
    return makeTask(PRESETS.vzor1.men, PRESETS.vzor1.women, side);
  }

  // ---------- UI ----------
  const ST_OPTS = () => [["", "?"], ["accept", T("gs.st_accept")], ["maybe", T("gs.st_maybe")], ["reject", T("gs.st_reject")]];

  function prefTable(names, lists, title, otherCount, ghost) {
    const n = Math.max(otherCount, ...Object.values(lists).map((l) => l.length));
    const head = h("tr", {}, h("th", { text: "" }), ...Array.from({ length: n }, (_, i) => h("th", { class: "muted", text: String(i + 1) })));
    const rows = names.map((k) => h("tr", {}, h("th", { text: k }), ...Array.from({ length: n }, (_, i) => h("td", { text: lists[k][i] || "" }))));
    if (ghost) rows.push(h("tr", { class: "muted" }, h("th", { text: "G" }), h("td", { text: "∅", colspan: n })));
    return h("div", {}, h("p", { class: "gs-cap", text: title }), h("table", { class: "gs-pref" }, h("thead", {}, head), h("tbody", {}, rows)));
  }

  function diagram(task, rows) {
    const top = task.P, bottom = task.R.slice();
    if (task.P.length > task.R.length) bottom.push("G");
    const W = 64 * Math.max(top.length, bottom.length + (task.R.length > task.P.length ? 0 : 0)) + 20, H = 110;
    const x = (i, n) => 10 + 32 + i * ((W - 84) / Math.max(1, n - 1));
    const tx = {}, bx = {};
    const topAll = task.R.length > task.P.length ? [...top, "G"] : top;
    topAll.forEach((p, i) => (tx[p] = x(i, topAll.length)));
    bottom.forEach((r, i) => (bx[r] = x(i, bottom.length)));
    let s = `<svg class="gs-svg" viewBox="0 0 ${W} ${H}" role="img">`;
    s += `<defs><marker id="gsa" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="context-stroke"/></marker></defs>`;
    for (const p of top) {
      const row = rows[p];
      if (!row || row.lock || !row.to || row.to === SINGLE) continue;
      const cls = row.st || "none";
      s += `<line class="gs-ar gs-${cls}" x1="${tx[p]}" y1="24" x2="${bx[row.to]}" y2="84" marker-end="url(#gsa)"/>`;
    }
    for (const p of topAll) {
      const row = rows[p] || {};
      const cls = p === "G" ? "ghost" : row.lock ? "gone" : row.to === SINGLE ? "single" : "";
      s += `<circle class="gs-nd ${cls}" cx="${tx[p]}" cy="16" r="4"/><text class="gs-lb ${cls}" x="${tx[p]}" y="10" text-anchor="middle">${p}</text>`;
    }
    for (const r of bottom) s += `<circle class="gs-nd ${r === "G" ? "ghost" : ""}" cx="${bx[r]}" cy="92" r="4"/><text class="gs-lb" x="${bx[r]}" y="108" text-anchor="middle">${r}</text>`;
    return s + "</svg>";
  }

  FT.register("gale-shapley", (el, opts) => {
    const tips = [];
    for (let i = 1; T(`gs.tip${i}`) !== `gs.tip${i}`; i++) tips.push(T(`gs.tip${i}`));
    const ui = shell(el, { title: T("gs.title"), hint: T("gs.hint"), tips });
    let level = Number(opts.level) || 1, side = opts.side === "w" ? "w" : "m", preset = opts.preset || "";
    let task, sol, rounds = [], hints = 0;

    const lvl = select(T("common.level"), [["1", T("gs.level1")], ["2", T("gs.level2")], ["3", T("gs.level3")], ["4", T("gs.level4")], ["vzor1", T("gs.vzor1")], ["vzor2", T("gs.vzor2")]],
      preset || String(level), (v) => { if (v.startsWith("vzor")) { preset = v; } else { preset = ""; level = Number(v); } fresh(); });
    const sideSel = select(T("gs.side"), [["m", T("gs.side_m")], ["w", T("gs.side_w")]], side, (v) => { side = v; fresh(true); });
    ui.settings.append(lvl, sideSel);

    const task_p = h("div", { class: "ft-task" });
    const prefs = h("div", { class: "gs-prefs" });
    const roundsBox = h("div", { class: "gs-rounds" });
    const addBtn = h("button", { type: "button", class: "btn btn-small", text: T("gs.add_round"), onclick: () => addRound() });
    const rmBtn = h("button", { type: "button", class: "btn btn-small", text: T("gs.remove_round"), onclick: () => { const r = rounds.pop(); if (r) r.box.remove(); refresh(); } });
    const endBox = h("div", { class: "gs-end" });
    const costIn = h("input", { class: "ft-cell gs-cost", inputmode: "numeric", autocomplete: "off", "aria-label": T("gs.cost") });
    const singleIn = h("input", { class: "ft-cell gs-single", autocomplete: "off", placeholder: T("gs.single_ph"), "aria-label": T("gs.singles") });
    endBox.append(
      h("p", { class: "ft-sec", text: T("gs.s2") }),
      h("label", { class: "ft-field" }, h("span", { text: T("gs.cost") }), costIn),
      h("label", { class: "ft-field" }, h("span", { text: T("gs.singles") }), singleIn));
    ui.body.append(task_p, prefs, h("p", { class: "ft-sec", text: T("gs.s1") }), h("p", { class: "muted ft-small", html: T("gs.s1_help") }), roundsBox, h("div", { class: "ft-row" }, addBtn, rmBtn), endBox);

    const roleP = () => T(side === "w" ? "gs.women" : "gs.men"), roleR = () => T(side === "w" ? "gs.men" : "gs.women");

    function fresh(keepLists) {
      if (preset) { const p = PRESETS[preset]; task = makeTask(p.men, p.women, keepLists ? side : (side = p.side)); sideSel.querySelector("select").value = side; }
      else if (keepLists && task) {
        // rovnaké zoznamy, len si muži a ženy vymenia úlohy
        const j = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.join("")]));
        const men = task.side === "w" ? task.rp : task.pp, women = task.side === "w" ? task.pp : task.rp;
        task = makeTask(j(men), j(women), side);
      } else task = generate(level, side, rng(newSeed()).next);
      sol = solve(task);
      hints = 0;
      task_p.innerHTML = T("gs.task", { p: roleP(), r: roleR() });
      prefs.innerHTML = "";
      const ghostP = task.P.length < task.R.length, ghostR = task.R.length < task.P.length;
      prefs.append(
        prefTable(task.P, task.pp, T("gs.proposers", { who: roleP() }), task.R.length, ghostP),
        prefTable(task.R, task.rp, T("gs.receivers", { who: roleR() }), task.P.length, ghostR));
      roundsBox.innerHTML = ""; rounds = [];
      costIn.value = ""; singleIn.value = ""; costIn.className = "ft-cell gs-cost"; singleIn.className = "ft-cell gs-single";
      addRound();
      ui.fb.hidden = true; ui.hint.hidden = true; ui.sol.hidden = true;
    }

    function addRound() {
      const k = rounds.length + 1;
      const box = h("div", { class: "gs-round" });
      const cells = {};
      const tbody = h("tbody", {});
      for (const p of task.P) {
        const to = h("select", { class: "ft-select gs-to", "aria-label": `${T("gs.beh")} ${k}: ${p} →` },
          h("option", { value: "", text: "?" }), ...task.R.map((r) => h("option", { value: r, text: r })), h("option", { value: SINGLE, text: T("gs.single") }));
        const st = h("select", { class: "ft-select gs-st", "aria-label": `${T("gs.beh")} ${k}: ${p}` }, ST_OPTS().map(([v, t]) => h("option", { value: v, text: t })));
        const lock = h("span", { class: "muted gs-lock" });
        const mark = h("span", { class: "ft-badge" });
        to.addEventListener("change", refresh); st.addEventListener("change", refresh);
        cells[p] = { to, st, lock, mark };
        tbody.append(h("tr", {}, h("th", { text: p }), h("td", {}, to, lock), h("td", {}, st), h("td", {}, mark)));
      }
      const svg = h("div", { class: "gs-fig" });
      box.append(h("p", { class: "gs-beh", text: `${T("gs.beh")} ${k}` }),
        h("div", { class: "gs-round-in" },
          h("table", { class: "gs-tab" }, h("thead", {}, h("tr", {}, h("th", { text: roleP() }), h("th", { text: T("gs.col_to") }), h("th", { text: T("gs.col_st") }), h("th", { text: "" }))), tbody),
          svg));
      roundsBox.append(box);
      rounds.push({ box, cells, svg });
      refresh();
      return rounds[rounds.length - 1];
    }

    const readRow = (c) => ({ to: c.to.value, st: c.to.value === SINGLE ? "" : c.st.value });

    /** Zamkne riadky tých, čo už sú hotoví alebo single (podľa vlastných krokov študenta) a prekreslí obrázky. */
    function refresh() {
      let st = initState(task);
      for (const r of rounds) {
        const rows = {};
        for (const p of task.P) {
          const c = r.cells[p];
          let lock = null;
          if (p in st.done) lock = `✓ ${st.done[p]}`;
          else if (st.single.has(p)) lock = T("gs.single");
          c.to.hidden = c.st.hidden = !!lock;
          c.lock.textContent = lock || "";
          c.st.disabled = c.to.value === SINGLE;
          rows[p] = lock ? { lock: true } : readRow(c);
        }
        r.svg.innerHTML = diagram(task, rows);
        st = apply(task, st, rows);
      }
    }

    function clearMarks() {
      rounds.forEach((r) => Object.values(r.cells).forEach((c) => {
        [c.to, c.st].forEach((x) => x.classList.remove("is-ok", "is-bad"));
        c.mark.textContent = ""; c.mark.className = "ft-badge";
      }));
      costIn.classList.remove("is-ok", "is-bad"); singleIn.classList.remove("is-ok", "is-bad");
    }

    /** Prejde BEHy študenta; vráti chyby a prvé miesto, kde treba pokračovať. */
    function evaluate(mark) {
      const msgs = [];
      let st = initState(task), first = null;
      for (let k = 0; k < rounds.length; k++) {
        const r = rounds[k];
        if (finished(task, st)) {
          msgs.push(T("gs.extra_round", { k: k + 1 }));
          first = first || { kind: "extra", k };
          break;
        }
        const exp = round(task, st);
        const rows = {};
        for (const p of task.P) {
          const e = exp.rows[p], c = r.cells[p];
          if (e.lock) { rows[p] = { lock: true }; continue; }
          const got = readRow(c);
          rows[p] = got;
          const okTo = got.to === e.to, okSt = got.st === e.st;
          if (mark) {
            if (got.to) c.to.classList.add(okTo ? "is-ok" : "is-bad");
            if (e.to !== SINGLE && got.st) c.st.classList.add(okSt ? "is-ok" : "is-bad");
            const full = got.to && (e.to === SINGLE || got.st);
            c.mark.textContent = !full ? "–" : okTo && okSt ? "✓" : "✗";
            c.mark.className = "ft-badge " + (!full ? "" : okTo && okSt ? "is-ok" : "is-bad");
          }
          if (!got.to || (got.to !== SINGLE && !got.st)) {
            msgs.push(T("gs.row_empty", { k: k + 1, p }));
            first = first || { kind: "empty", k, p, e, why: exp.why };
          } else if (!okTo) {
            msgs.push(T("gs.row_to", { k: k + 1, p }));
            first = first || { kind: "to", k, p, e, why: exp.why, st };
          } else if (!okSt) {
            msgs.push(T("gs.row_st", { k: k + 1, p, r: got.to }));
            first = first || { kind: "st", k, p, e, why: exp.why };
          }
        }
        st = apply(task, st, rows);
      }
      if (!first && !finished(task, st)) { msgs.push(T("gs.not_finished")); first = { kind: "more", k: rounds.length }; }
      ui.part(T("gs.s1"), rounds.length && !msgs.length);
      // záver
      const cost = costIn.value.trim(), singles = singleIn.value.toUpperCase().replace(/[^A-Z]/g, "").split("").sort().join("");
      const expS = sol.singles.slice().sort().join("");
      if (!cost) { msgs.push(T("gs.cost_empty")); first = first || { kind: "cost" }; }
      else {
        const ok = Number(cost) === sol.cost;
        if (mark) costIn.classList.add(ok ? "is-ok" : "is-bad");
        if (!ok) { msgs.push(T("gs.cost_bad")); first = first || { kind: "cost" }; }
      }
      ui.part(T("gs.cost"), Number(cost) === sol.cost && cost !== "");
      const singlesOk = singles === expS;
      if (mark && (singleIn.value.trim() || expS === "")) singleIn.classList.add(singlesOk ? "is-ok" : "is-bad");
      if (!singlesOk) { msgs.push(T("gs.singles_bad")); first = first || { kind: "singles" }; }
      ui.part(T("gs.singles"), singlesOk);
      return { msgs, first };
    }

    function hintText(f) {
      if (!f) return T("gs.goal_done");
      if (f.kind === "extra") return T("gs.goal_extra");
      if (f.kind === "more") return T("gs.goal_more");
      if (f.kind === "cost") return T("gs.goal_cost");
      if (f.kind === "singles") return T("gs.goal_singles");
      const e = f.e, w = e.to !== SINGLE ? f.why[e.to] : null;
      if (f.kind === "to" || (f.kind === "empty" && !rounds[f.k].cells[f.p].to.value)) {
        if (e.to === SINGLE) return T("gs.goal_single", { p: f.p });
        if (!e.isNew) return T("gs.goal_held", { p: f.p });
        return T("gs.goal_propose", { p: f.p });
      }
      if (w && e.st === "reject" && e.unacc) return T("gs.goal_unacc", { r: e.to, p: f.p });
      if (w) return T("gs.goal_decide", { r: e.to, c: w.cands.join(", ") });
      return T("gs.goal_done");
    }

    function fillSolution() {
      while (rounds.length < sol.rounds.length) addRound();
      while (rounds.length > sol.rounds.length) rounds.pop().box.remove();
      sol.rounds.forEach((r, k) => {
        for (const p of task.P) {
          const e = r.rows[p], c = rounds[k].cells[p];
          if (e.lock) continue;
          c.to.value = e.to; c.st.value = e.st;
        }
      });
      costIn.value = String(sol.cost);
      singleIn.value = sol.singles.join(", ");
      refresh();
      // zápis ako na papieri
      ui.sol.innerHTML = "";
      const lines = sol.rounds.map((r, k) => {
        const byR = {};
        for (const p of task.P) { const e = r.rows[p]; if (!e.lock && e.to !== SINGLE) (byR[e.to] = byR[e.to] || []).push([p, e.st, e.unacc]); }
        const parts = Object.keys(byR).sort().map((rr) => {
          const c = byR[rr].sort((a, b) => task.rp[rr].indexOf(a[0]) - task.rp[rr].indexOf(b[0]));
          const ok = c.filter((x) => !x[2]);
          return `${rr}: ${ok.map((x) => x[0]).join(" > ")}${c.some((x) => x[2]) ? (ok.length ? " " : "") + c.filter((x) => x[2]).map((x) => x[0]).join(", ") + " " + T("gs.unacc_mark") : ""} → ` +
            c.map((x) => `${x[0]} ${T("gs.st_" + x[1])}`).join(", ");
        });
        const singles = task.P.filter((p) => r.rows[p].to === SINGLE);
        if (singles.length) parts.push(T("gs.sol_single", { p: singles.join(", ") }));
        return h("li", { html: `<b>${T("gs.beh")} ${k + 1}</b>: ${parts.join("; ")}` });
      });
      ui.sol.append(
        h("p", { class: "ft-sec", text: T("common.solution") }),
        h("ol", { class: "gs-sol" }, lines),
        h("p", { html: T("gs.sol_pairs", { pairs: sol.parts.map((x) => `${x[0]}–${x[1]}`).join(", ") }) }),
        h("p", { html: T("gs.sol_cost", { sum: sol.parts.map((x) => `(${x[2]} + ${x[3]})`).join(" + "), cost: sol.cost }) }),
        h("p", { html: T("gs.sol_singles", { s: sol.singles.length ? sol.singles.join(", ") : "–" }) }));
      ui.sol.hidden = false;
    }

    ui.btn(T("common.check"), () => { clearMarks(); const { msgs } = evaluate(true); feedback(ui.fb, !msgs.length, msgs); }, true);
    ui.btn(T("common.hint"), () => {
      hints++;
      const { first } = evaluate(false);
      ui.hint.innerHTML = `<p><b>${T("common.hint")}</b> ${hintText(first)}</p>`;
      ui.hint.hidden = false;
    });
    ui.btn(T("common.solution"), () => { fillSolution(); clearMarks(); const { msgs } = evaluate(true); feedback(ui.fb, !msgs.length, msgs); });
    ui.btn(T("common.new"), () => fresh());

    fresh(false);
  });

  window.FT.gs = { solve, round, makeTask, PRESETS, generate };
})();
