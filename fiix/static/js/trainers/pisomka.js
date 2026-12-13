/* FIIX: písomka nanečisto z ADM.
   Študent si vyberie témy, náročnosť a čas. Každá téma je jedna úloha: buď tréner algebry / tokov / párovania
   v režime písomky (bez nápovedy, kontroly a riešenia), alebo úloha z grafov s kľúčom (TG2.PX).
   Variant určuje seed: Math.random sa počas generovania nahradí deterministickým generátorom,
   takže po obnovení stránky vznikne ten istý variant. Odpovede sa ukladajú v prehliadači (localStorage).
   Body za úlohu sa delia rovným dielom medzi jej časti. */
(function () {
  "use strict";
  const { T, h, rng } = window.FT;
  const TG2 = window.TG2;
  const LS = "fiix.adm.pisomka", LS_HIST = "fiix.adm.pisomka.hist";

  // id, tréner alebo úloha z grafov, body, téma skúšky, úroveň pre [ľahšia, ako na skúške, ťažšia];
  // v ťažšej písomke majú tréneri algebry veľké čísla (nums: "l") a hard prepíše ďalšie nastavenia
  const TASKS = [
    { id: "gauss", tr: "gauss", pts: 4, exam: true, lv: ["1", "2", "4"] },
    { id: "cramer", tr: "cramer", pts: 4, exam: true, lv: ["1", "2", "4"] },
    { id: "lu", tr: "lu", pts: 4, exam: true, lv: ["1", "1", "2"], opts: (r) => ({ mode: r.next() < 0.5 ? "sys" : "inv" }) },
    { id: "transformacie", tr: "transformacie", pts: 3, exam: true, lv: ["1", "2", "3"], opts: () => ({ dim: "3" }) },
    { id: "toky", tr: "toky", pts: 4, exam: true, lv: ["1", "1", "1"], hard: { preset: "gen2" } },
    { id: "gale-shapley", tr: "gale-shapley", pts: 3, exam: true, lv: ["1", "2", "4"] },
    { id: "dijkstra", g: "dijkstra", pts: 3, exam: true, lv: [1, 2, 3] },
    { id: "prehladavanie", g: "prehladavanie", pts: 3, exam: true, lv: [1, 2, 3] },
    { id: "steiner", g: "steiner", pts: 2, exam: true, lv: [1, 2, 3] },
    { id: "inverzna", tr: "inverzna", pts: 3, lv: ["1", "2", "4"] },
    { id: "determinant", tr: "determinant", pts: 2, lv: ["1", "3", "4"] },
    { id: "nasobenie", tr: "nasobenie", pts: 2, lv: ["1", "2", "3"] },
    { id: "vlastne-cisla", tr: "vlastne-cisla", pts: 4, lv: ["1", "2", "3"] },
    { id: "kostra", g: "kostra", pts: 3, lv: [1, 2, 3] },
    { id: "hamilton", g: "hamilton", pts: 3, lv: [1, 2, 3] },
    { id: "kriticka-cesta", g: "kriticka-cesta", pts: 3, lv: [1, 2, 3] },
  ];
  const BY = Object.fromEntries(TASKS.map((t) => [t.id, t]));
  const MODES = ["easy", "real", "hard"];
  const TIMES = [45, 60, 90, 120];
  const title = (id) => T("px.t_" + id);

  // ---------- pomocné ----------
  function withSeed(seed, fn) {
    const old = Math.random;
    Math.random = rng(seed).next;
    try { return fn(); } finally { Math.random = old; }
  }
  function hashSeed(base, id) {
    let x = base >>> 0;
    for (const ch of id) x = Math.imul(x ^ ch.charCodeAt(0), 2654435761) >>> 0;
    return x || 1;
  }
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* plný alebo zakázaný storage */ } };
  const grade = (pc) => (pc >= 92 ? "A" : pc >= 83 ? "B" : pc >= 74 ? "C" : pc >= 65 ? "D" : pc >= 56 ? "E" : "FX");
  const fmt = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  const round1 = (x) => Math.round(x * 10) / 10;

  /** Áno / Nie priamo pri tlačidle (window.confirm niektoré vložené prehliadače blokujú). */
  function ask(btn, question, yes) {
    if (btn.nextElementSibling && btn.nextElementSibling.classList.contains("px-ask")) return;
    const box = h("span", { class: "px-ask" }, h("span", { text: question }),
      h("button", { type: "button", class: "btn btn-small btn-primary", text: T("px.ask_yes"), onclick: () => { box.remove(); btn.hidden = false; yes(); } }),
      h("button", { type: "button", class: "btn btn-small", text: T("px.ask_no"), onclick: () => { box.remove(); btn.hidden = false; } }));
    btn.hidden = true;
    btn.after(box);
  }

  // ---------- jedna úloha ----------
  /** Pripraví úlohu do boxu; vráti objekt s grade(), sol(el), fields(). */
  function mountTask(box, t, st) {
    const seed = hashSeed(st.seed, t.id), lvl = t.lv[MODES.indexOf(st.mode)];
    if (t.tr) {
      const el = h("div", { class: "trainer", "data-trainer": t.tr });
      const hard = st.mode === "hard";
      const opts = Object.assign({ level: lvl }, hard ? { nums: "l" } : {}, hard && t.hard ? t.hard : {}, t.opts ? t.opts(rng(seed ^ 0x5bd1e995)) : {});
      for (const [k, v] of Object.entries(opts)) el.dataset["opt" + k[0].toUpperCase() + k.slice(1)] = v;
      box.append(el);
      withSeed(seed, () => FT.mount(box));
      const ui = el.ftUi;
      return {
        grade() {
          if (!ui || !ui.checkFn) return [{ label: title(t.id), ok: false }];
          ui.parts.clear();
          try { ui.checkFn(); } catch (e) { console.error(e); }
          const parts = [...ui.parts].map(([label, ok]) => ({ label, ok }));
          return parts.length ? parts : [{ label: title(t.id), ok: false }];
        },
        sol(target) {
          const copy = h("div", { class: "trainer", "data-trainer": t.tr });
          for (const [k, v] of Object.entries(el.dataset)) if (k.startsWith("opt")) copy.dataset[k] = v;
          target.append(copy);
          withSeed(seed, () => FT.mount(target));
          if (copy.ftUi && copy.ftUi.solveFn) copy.ftUi.solveFn();
        },
      };
    }
    const P = TG2.PX[t.g];
    const d = withSeed(seed, () => P.gen(lvl));
    const wrap = h("div", { class: "tgw px-graph", html: P.html(d) });
    box.append(wrap);
    withSeed(seed + 1, () => P.mount(wrap, d));
    return {
      grade() {
        return P.key(d).map((p) => {
          const v = P.read(wrap, p), ok = TG2.judge(p, v);
          const f = wrap.querySelector(`[data-p="${p.id}"]`);
          if (f) { f.classList.toggle("ok-c", ok); f.classList.toggle("bad-c", !ok); }
          const given = (Array.isArray(v) ? v.join(" ") : String(v || "")).trim();
          return { label: p.label, ok, given: /[0-9A-Za-z]/.test(given) ? given : "", want: TG2.shown(p) };
        });
      },
      sol(target) { withSeed(seed + 2, () => P.sol(target, d)); },
    };
  }

  /** Polia úlohy, ktoré študent vypĺňa (bez nastavení trenažéra). */
  const fieldsOf = (box) => [...box.querySelectorAll("input, select, textarea")].filter((f) => !f.closest(".ft-settings"));
  const bodyButtons = (box) => [...box.querySelectorAll(".ft-body button")];

  function snapshot(box) {
    return fieldsOf(box).map((f) => (f.type === "checkbox" || f.type === "radio" ? (f.checked ? 1 : 0) : f.value));
  }
  function restore(box, saved) {
    if (!saved) return;
    for (const i of saved.c || []) { const b = bodyButtons(box)[i]; if (b) b.click(); }
    const vals = saved.f || [];
    for (let i = 0; i < vals.length; i++) {
      const f = fieldsOf(box)[i];   // polia sa môžu dotvárať podľa predchádzajúcich (napr. vektory podľa λ)
      if (!f) continue;
      if (f.type === "checkbox" || f.type === "radio") { if (!!vals[i] === f.checked) continue; f.checked = !!vals[i]; }
      else { if (f.value === vals[i]) continue; f.value = vals[i]; }
      f.dispatchEvent(new Event("input", { bubbles: true }));
      f.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  FT.register("pisomka", (root) => {
    root.classList.add("ft", "px");
    let st = load(LS, null), timer = null;
    const held = () => (st.held || 0) + (st.paused ? Date.now() - st.paused : 0);
    const left = () => (st.start + st.min * 60000 + held() - Date.now()) / 1000;
    const elapsed = () => ((st.end || Date.now()) - st.start - held()) / 1000;
    const store = () => save(LS, st);

    // ---------- úvod: výber tém, náročnosti a času ----------
    function intro() {
      clearInterval(timer);
      const prev = load(LS + ".cfg", null);
      const cfg = { sel: prev ? prev.sel.filter((id) => BY[id]) : TASKS.filter((t) => t.exam).map((t) => t.id), mode: prev ? prev.mode : "real", min: prev ? prev.min : 90 };
      root.innerHTML = "";
      const running = st && !st.done;
      root.append(h("div", { class: "ft-head" },
        h("p", { class: "ft-kicker", text: T("px.kicker") }),
        h("h3", { class: "ft-title", text: T("px.title") }),
        h("p", { class: "ft-hint", html: T("px.lead") })));
      if (running) {
        const cont = h("button", { type: "button", class: "btn btn-primary", text: T(st.paused ? "px.resume_paused" : "px.resume"), onclick: () => exam() });
        const drop = h("button", { type: "button", class: "btn", text: T("px.discard"), onclick: () => ask(drop, T("px.discard_q"), () => { st = null; localStorage.removeItem(LS); intro(); }) });
        root.append(h("div", { class: "px-note" }, h("p", { html: T("px.running", { n: st.sel.length }) }), h("div", { class: "ft-row" }, cont, drop)));
      } else if (st && st.done) {
        root.append(h("div", { class: "ft-row" }, h("button", { type: "button", class: "btn", text: T("px.last_result"), onclick: () => result() })));
      }

      const sum = h("p", { class: "px-sum" });
      const boxes = {};
      const group = (exam) => h("div", { class: "px-topics" }, TASKS.filter((t) => !!t.exam === exam).map((t) => {
        const cb = h("input", { type: "checkbox", checked: cfg.sel.includes(t.id), onchange: () => { cfg.sel = TASKS.map((x) => x.id).filter((id) => (id === t.id ? cb.checked : cfg.sel.includes(id))); upd(); } });
        boxes[t.id] = cb;
        return h("label", { class: "px-topic" }, cb, h("span", { text: title(t.id) }), h("span", { class: "px-pts", text: T("px.pts", { n: t.pts }) }));
      }));
      const preset = (ids) => { cfg.sel = ids; for (const [id, cb] of Object.entries(boxes)) cb.checked = ids.includes(id); upd(); };
      const presets = h("div", { class: "ft-row" },
        h("button", { type: "button", class: "btn btn-small", text: T("px.preset_exam"), onclick: () => preset(TASKS.filter((t) => t.exam).map((t) => t.id)) }),
        h("button", { type: "button", class: "btn btn-small", text: T("px.preset_all"), onclick: () => preset(TASKS.map((t) => t.id)) }),
        h("button", { type: "button", class: "btn btn-small", text: T("px.preset_none"), onclick: () => preset([]) }));

      const modes = h("div", { class: "px-modes" }, MODES.map((m) => {
        const r = h("input", { type: "radio", name: "px-mode", value: m, checked: cfg.mode === m, onchange: () => { cfg.mode = m; } });
        return h("label", { class: "px-mode" }, r, h("b", { text: T("px.mode_" + m) }), h("span", { class: "muted", text: T("px.mode_" + m + "_d") }));
      }));

      const custom = h("input", { class: "ft-cell px-min", type: "number", min: "5", max: "300", step: "5", value: TIMES.includes(cfg.min) || !cfg.min ? "" : String(cfg.min), "aria-label": T("px.time_custom"),
        oninput: () => { const v = Math.round(+custom.value); if (v >= 5 && v <= 300) { cfg.min = v; timeBtns.forEach((b) => b.classList.remove("is-on")); } } });
      const timeBtns = [...TIMES, 0].map((m) => {
        const b = h("button", { type: "button", class: "btn btn-small" + (cfg.min === m ? " is-on" : ""), text: m ? T("px.min", { n: m }) : T("px.no_limit"),
          onclick: () => { cfg.min = m; custom.value = ""; timeBtns.forEach((x) => x.classList.toggle("is-on", x === b)); } });
        return b;
      });

      const start = h("button", { type: "button", class: "btn btn-primary", text: T("px.start"), onclick: () => {
        if (!cfg.sel.length) { sum.textContent = T("px.pick_one"); return; }
        const go = () => {
          save(LS + ".cfg", cfg);
          st = { seed: Math.floor(Math.random() * 2 ** 31) + 1, sel: cfg.sel.slice(), mode: cfg.mode, min: cfg.min, start: Date.now(), held: 0, paused: 0, ans: {}, done: false };
          store();
          exam();
        };
        if (running) ask(start, T("px.discard_q"), go); else go();
      } });

      function upd() {
        const pts = cfg.sel.reduce((s, id) => s + BY[id].pts, 0);
        sum.textContent = T("px.summary", { n: cfg.sel.length, p: pts });
      }
      root.append(
        h("p", { class: "ft-sec", text: T("px.s_topics") }), presets,
        h("p", { class: "px-group", text: T("px.group_exam") }), group(true),
        h("p", { class: "px-group", text: T("px.group_more") }), group(false),
        h("p", { class: "ft-sec", text: T("px.s_mode") }), modes,
        h("p", { class: "ft-sec", text: T("px.s_time") }), h("div", { class: "ft-row px-times" }, ...timeBtns, h("label", { class: "ft-field" }, h("span", { text: T("px.time_custom") }), custom)),
        h("ul", { class: "px-rules" }, ["rule1", "rule2", "rule3", "rule4"].map((k) => h("li", { html: T("px." + k) }))),
        sum, h("div", { class: "ft-actions" }, start));
      upd();
      history();
    }

    function history() {
      const hist = load(LS_HIST, []);
      if (!hist.length) return;
      root.append(h("p", { class: "ft-sec", text: T("px.history") }),
        h("div", { class: "px-scroll" }, h("table", { class: "px-hist" },
          h("thead", {}, h("tr", {}, ["h_date", "h_mode", "h_pts", "h_pc", "h_grade", "h_time"].map((k) => h("th", { text: T("px." + k) })))),
          h("tbody", {}, hist.map((r) => h("tr", {},
            h("td", { text: new Date(r.d).toLocaleDateString() }), h("td", { text: T("px.mode_" + r.m) }),
            h("td", { text: `${r.p} / ${r.t}` }), h("td", { text: r.pc + " %" }),
            h("td", {}, h("b", { class: r.g === "FX" ? "px-bad" : "px-ok", text: r.g })), h("td", { class: "px-mono", text: fmt(r.s) })))))));
    }

    // ---------- písomka ----------
    let mounted = [];
    function renderTasks(host) {
      mounted = st.sel.map((id, i) => {
        const t = BY[id];
        const box = h("div", { class: "px-body" });
        const sec = h("section", { class: "px-task" },
          h("h3", { class: "px-task-h" }, h("span", { text: `${i + 1}. ${title(id)}` }), h("span", { class: "px-pts", text: T("px.pts", { n: t.pts }) })), box);
        host.append(sec);
        let api;
        try { api = mountTask(box, t, st); } catch (e) { console.error(e); box.textContent = "Error: " + e.message; api = { grade: () => [{ label: title(id), ok: false }], sol() {} }; }
        restore(box, st.ans[id]);
        return { id, t, box, sec, api };
      });
    }

    function exam() {
      clearInterval(timer);
      root.innerHTML = "";
      const time = h("span", { class: "px-time" });
      const pauseBtn = h("button", { type: "button", class: "btn btn-small", text: "⏸ " + T("px.pause"), onclick: () => { st.paused = Date.now(); store(); view(); } });
      const subBtn = h("button", { type: "button", class: "btn btn-small btn-primary", text: T("px.submit"), onclick: () => ask(subBtn, T("px.submit_q"), submit) });
      const bar = h("div", { class: "px-bar" }, h("b", { text: T("px.title") }), h("span", {}, h("span", { text: T(st.min ? "px.left" : "px.elapsed") + " " }), time), h("span", { class: "px-bar-btns" }, pauseBtn, subBtn));
      const paused = h("div", { class: "px-paused" }, h("p", { html: T("px.paused") }),
        h("button", { type: "button", class: "btn btn-primary", text: "▶ " + T("px.continue"), onclick: () => { st.held = (st.held || 0) + Date.now() - st.paused; st.paused = 0; store(); view(); } }));
      const tasks = h("div", { class: "px-tasks px-exam" });
      root.append(bar, paused, tasks);
      renderTasks(tasks);
      // ukladanie odpovedí
      let pending = 0;
      const persist = () => { clearTimeout(pending); pending = setTimeout(() => { for (const m of mounted) { const a = st.ans[m.id] || (st.ans[m.id] = { c: [] }); a.f = snapshot(m.box); } store(); }, 300); };
      for (const m of mounted) {
        m.box.addEventListener("input", persist);
        m.box.addEventListener("change", persist);
        m.box.addEventListener("click", (e) => {
          const b = e.target.closest(".ft-body button");
          if (!b || !e.isTrusted) return;
          const a = st.ans[m.id] || (st.ans[m.id] = { c: [] });
          (a.c || (a.c = [])).push(bodyButtons(m.box).indexOf(b));
          persist();
        });
      }
      function tick() {
        if (st.done) return;
        if (st.min) {
          const s = left();
          time.textContent = fmt(s);
          time.classList.toggle("px-low", s < 300);
          if (s <= 0 && !st.paused) submit();
        } else time.textContent = fmt(elapsed());
      }
      function view() {
        const p = !!st.paused;
        tasks.hidden = p; paused.hidden = !p; pauseBtn.hidden = p; subBtn.hidden = p;
        tick();
      }
      timer = setInterval(tick, 1000);
      view();
    }

    function submit() {
      clearInterval(timer);
      for (const m of mounted) { const a = st.ans[m.id] || (st.ans[m.id] = { c: [] }); a.f = snapshot(m.box); }
      st.done = true; st.paused = 0; st.end = Date.now();
      store();
      const r = result();
      const hist = load(LS_HIST, []);
      hist.unshift({ d: st.end, m: st.mode, p: round1(r.got), t: r.total, pc: r.pc, g: r.g, s: Math.round(elapsed()) });
      save(LS_HIST, hist.slice(0, 10));
    }

    // ---------- výsledok ----------
    function result() {
      clearInterval(timer);
      root.innerHTML = "";
      const tasks = h("div", { class: "px-tasks px-done" });
      const head = h("div", { class: "px-result" });
      root.append(head, tasks);
      renderTasks(tasks);
      let got = 0, total = 0;
      for (const m of mounted) {
        const parts = m.api.grade();
        const ok = parts.filter((p) => p.ok).length, pts = (m.t.pts * ok) / parts.length;
        got += pts; total += m.t.pts;
        m.box.inert = true;
        const sol = h("div", { class: "px-sol" });
        const det = h("details", { class: "px-sol-box" }, h("summary", { text: T("px.solution") }), sol);
        det.addEventListener("toggle", () => { if (det.open && !sol.childNodes.length) { try { m.api.sol(sol); } catch (e) { console.error(e); } } });
        m.sec.querySelector(".px-pts").textContent = `${round1(pts)} / ${m.t.pts}`;
        m.sec.insertBefore(h("ul", { class: "px-parts" }, parts.map((p) => h("li", { class: p.ok ? "px-ok" : "px-bad" },
          h("span", { class: "px-mark", text: p.ok ? "✓" : "✗" }), h("span", { text: p.label }),
          p.want !== undefined && !p.ok ? h("span", { class: "muted", text: ` ${T("px.given")}: ${p.given || "—"} · ${T("px.correct")}: ${p.want}` }) : ""))), m.box);
        m.sec.append(det);
      }
      const pc = total ? Math.round((100 * got) / total) : 0, g = grade(pc);
      head.append(
        h("p", { class: "ft-kicker", text: T("px.result") }),
        h("p", { class: "px-score" }, h("b", { text: `${round1(got)} / ${total} ${T("px.points")}` }), h("span", { text: ` · ${pc} % · ` }), h("b", { class: g === "FX" ? "px-bad" : "px-ok", text: g })),
        h("p", { class: "muted", text: `${T("px.mode_" + st.mode)} · ${T("px.net_time")}: ${fmt(elapsed())}` }),
        h("p", { class: "muted ft-small", text: T("px.scale") }),
        h("div", { class: "ft-row" },
          h("button", { type: "button", class: "btn btn-primary", text: T("px.new"), onclick: () => intro() })));
      return { got, total, pc, g };
    }

    if (st && st.done) result();
    else intro();
  });
})();
