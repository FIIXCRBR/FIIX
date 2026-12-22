// FIIX: тема, квизы и карточки в уроке, проверка задач через /api/check, ИИ-помощник через /api/ai.
(() => {
  "use strict";
  const T = JSON.parse(document.getElementById("fiix-i18n")?.textContent || "{}");
  const t = (key) => T[key] || key;
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content || "";

  // --- тема ---
  const root = document.documentElement;
  for (const select of document.querySelectorAll("[data-theme-select]")) {
    select.value = root.dataset.theme || "auto";
    select.addEventListener("change", () => {
      root.dataset.theme = select.value;
      try { localStorage.setItem("fiix-theme", select.value); } catch (e) { /* приватный режим */ }
    });
  }

  // --- шрифт: обычный, для дислексии, быстрое чтение (разметка слов в конце файла) ---
  for (const select of document.querySelectorAll("[data-font-select]")) {
    select.value = root.dataset.font || "default";
    select.addEventListener("change", () => {
      root.dataset.font = select.value;
      try { localStorage.setItem("fiix-font", select.value); } catch (e) { /* приватный режим */ }
      document.dispatchEvent(new CustomEvent("fiix:font"));
    });
  }

  // --- квиз: правильные ответы в разметке, проверка в браузере ---
  for (const quiz of document.querySelectorAll("[data-quiz]")) {
    const button = quiz.querySelector("[data-quiz-check]");
    const result = quiz.querySelector(".quiz-result");
    const explain = quiz.querySelector(".quiz-explain");
    const options = [...quiz.querySelectorAll(".quiz-option")];
    // смена ответа сбрасывает прошлую проверку
    quiz.addEventListener("change", () => {
      for (const opt of options) opt.classList.remove("is-right", "is-wrong");
      result.textContent = "";
    });
    button.addEventListener("click", () => {
      let allRight = true;
      for (const opt of options) {
        const shouldBe = opt.dataset.ok === "1";
        const picked = opt.querySelector("input").checked;
        opt.classList.toggle("is-right", picked && shouldBe);
        opt.classList.toggle("is-wrong", picked && !shouldBe);
        if (picked !== shouldBe) allRight = false;
      }
      result.textContent = allRight ? t("quiz.correct") : t("quiz.wrong");
      if (explain && allRight) explain.hidden = false;
    });
  }

  // --- карточки: очередь «знаю / ещё раз», всё в браузере ---
  for (const deck of document.querySelectorAll("[data-cards]")) {
    const all = [...deck.querySelectorAll(".cards-list li")].map((li) => ({
      front: li.querySelector(".card-front").innerHTML,
      back: li.querySelector(".card-back").innerHTML,
    }));
    const stage = deck.querySelector(".cards-stage");
    const q = (name) => deck.querySelector(`[data-cards-${name}]`);
    const card = q("card"), side = q("side"), text = q("text"), count = q("count"), done = q("done");
    let queue = [], known = 0, flipped = false, reversed = false;
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const show = () => {
      const empty = queue.length === 0;
      card.hidden = empty; done.hidden = !empty;
      q("know").disabled = empty; q("again").disabled = empty;
      count.textContent = `${known} / ${all.length}`;
      if (empty) return;
      const c = queue[0];
      const back = flipped !== reversed;
      side.textContent = back ? deck.dataset.backLabel : deck.dataset.frontLabel;
      text.innerHTML = back ? c.back : c.front;
      card.classList.toggle("is-flipped", flipped);
    };
    const start = (mix) => { queue = mix ? shuffle([...all]) : [...all]; known = 0; flipped = false; show(); };
    card.addEventListener("click", () => { flipped = !flipped; show(); });
    q("know").addEventListener("click", () => { queue.shift(); known += 1; flipped = false; show(); });
    q("again").addEventListener("click", () => { queue.push(queue.shift()); flipped = false; show(); });
    q("shuffle").addEventListener("click", () => start(true));
    q("restart").addEventListener("click", () => start(false));
    q("reverse").addEventListener("click", () => { reversed = !reversed; flipped = false; show(); });
    deck.querySelector(".cards-list").hidden = true;
    stage.hidden = false;
    start(false);
  }

  // --- задачи с ответами: проверка на сервере ---
  const collect = (fieldset) => {
    const kind = fieldset.dataset.kind;
    if (kind === "code") {
      const v = fieldset.querySelector("[data-code]").value;
      return v.trim() === "" ? undefined : v;
    }
    if (kind === "text") {
      const v = fieldset.querySelector("input").value;
      return v.trim() === "" ? undefined : v;
    }
    const checked = [...fieldset.querySelectorAll("input:checked")].map((i) => i.value);
    if (kind === "multi") return checked.length ? checked : undefined;
    return checked[0];
  };

  // --- úlohy v C: editor, spustenie s vlastným vstupom, výsledky testov ---
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const outBlock = (box, label, text) => {
    box.appendChild(el("p", "code-label", label));
    box.appendChild(el("pre", "code-out", text === "" ? t("code.no_output") : text));
  };
  const statusText = { compile_error: "code.compile_error", runtime_error: "code.runtime_error",
                       timeout: "code.timeout", wrong: "code.wrong", ok: "code.ok" };
  const showReport = (fs, rep) => {
    const box = fs.querySelector("[data-code-result]");
    if (!box) return;
    box.replaceChildren();
    box.hidden = false;
    if (rep.status === "empty") { box.appendChild(el("p", "code-status", t("code.empty"))); return; }
    if (rep.status === "compile_error") {
      box.appendChild(el("p", "code-status is-bad", t("code.compile_error")));
      box.appendChild(el("pre", "code-out", rep.compile_output || ""));
      return;
    }
    const passed = rep.tests.filter((x) => x.ok).length;
    box.appendChild(el("p", "code-status " + (rep.passed ? "is-good" : "is-bad"),
                       `${t("code.passed")}: ${passed}/${rep.tests.length}`));
    const list = el("ol", "code-tests");
    rep.tests.forEach((test) => {
      const li = el("li", test.ok ? "is-good" : "is-bad");
      li.appendChild(el("span", "code-test-head",
        `${test.ok ? "✓" : "✗"} ${t("code.test")}${test.sample ? "" : " (" + t("code.hidden") + ")"}: ${t(statusText[test.status] || "code.wrong")}`));
      if (test.sample && !test.ok) {
        outBlock(li, t("code.input"), test.input);
        outBlock(li, t("code.expected"), test.expected);
        outBlock(li, t("code.got"), test.got);
      }
      list.appendChild(li);
    });
    box.appendChild(list);
  };

  for (const fs of document.querySelectorAll('[data-kind="code"]')) {
    const area = fs.querySelector("[data-code]");
    const task = fs.closest("[data-task]");
    const storeKey = "fiix-code:" + area.dataset.codeKey;
    try {
      const saved = localStorage.getItem(storeKey);
      if (saved !== null) area.value = saved;
    } catch (e) { /* приватный режим */ }
    area.addEventListener("input", () => {
      try { localStorage.setItem(storeKey, area.value); } catch (e) { /* ничего */ }
    });
    window.FiixEditor?.attach(area); // автоотступ, скобки, Tab: js/editor.js
    fs.querySelector("[data-code-reset]").addEventListener("click", () => {
      if (!window.confirm(t("code.reset_confirm"))) return;
      area.value = area.defaultValue;
      try { localStorage.removeItem(storeKey); } catch (e) { /* ничего */ }
    });
    const runBtn = fs.querySelector("[data-run]");
    const box = fs.querySelector("[data-code-result]");
    runBtn.addEventListener("click", async () => {
      box.hidden = false;
      box.replaceChildren(el("p", "code-status", t("code.running")));
      if (!area.value.trim()) { box.replaceChildren(el("p", "code-status", t("code.empty"))); return; }
      runBtn.disabled = true;
      try {
        const res = await fetch(task.dataset.runUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ code: area.value, stdin: fs.querySelector("[data-stdin]").value }),
        });
        const data = await res.json();
        box.replaceChildren();
        if (!res.ok) { box.appendChild(el("p", "code-status is-bad", data.error || t("task.network_error"))); return; }
        if (data.status === "compile_error") {
          box.appendChild(el("p", "code-status is-bad", t("code.compile_error")));
          box.appendChild(el("pre", "code-out", data.compile_output || ""));
          return;
        }
        if (data.status !== "ok") box.appendChild(el("p", "code-status is-bad", t(statusText[data.status] || "code.runtime_error")));
        outBlock(box, t("code.output"), data.stdout || "");
        if (data.stderr) outBlock(box, "stderr", data.stderr);
        if (data.exit_code) box.appendChild(el("p", "code-hint", `${t("code.exit_code")}: ${data.exit_code}`));
      } catch (e) {
        box.replaceChildren(el("p", "code-status is-bad", t("task.network_error")));
      } finally {
        runBtn.disabled = false;
      }
    });
  }

  for (const task of document.querySelectorAll("[data-task]")) {
    const form = task.querySelector("[data-parts]");
    const status = task.querySelector("[data-status]");
    const score = task.querySelector("[data-score]");
    const button = form.querySelector('button[type="submit"]');

    // правильные ответы: по запросу с сервера, одной части или всех
    const reveal = async (partId, trigger) => {
      trigger.disabled = true;
      try {
        const res = await fetch(task.dataset.answersUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify(partId === undefined ? {} : { part: partId }),
        });
        const data = await res.json();
        if (!res.ok) { status.textContent = data.error || t("task.network_error"); trigger.disabled = false; return; }
        for (const [pid, ans] of Object.entries(data.answers)) {
          const fs = form.querySelector(`[data-part="${CSS.escape(pid)}"]`);
          if (!fs) continue;
          fs.querySelector("[data-answer-text]").innerHTML = ans.html;
          fs.querySelector("[data-answer]").hidden = false;
          fs.querySelector("[data-show-answer]").hidden = true;
          for (const input of fs.querySelectorAll(".choice input")) {
            input.closest(".choice").classList.toggle("is-right", ans.values.includes(input.value));
          }
        }
        if (partId === undefined) trigger.hidden = true;
      } catch (e) {
        status.textContent = t("task.network_error");
        trigger.disabled = false;
      }
    };
    for (const fs of form.querySelectorAll("[data-part]")) {
      const btn = fs.querySelector("[data-show-answer]");
      btn.addEventListener("click", () => reveal(fs.dataset.part, btn));
    }
    const allBtn = form.querySelector("[data-show-all-answers]");
    allBtn.addEventListener("click", () => reveal(undefined, allBtn));

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const answers = {};
      for (const fs of form.querySelectorAll("[data-part]")) {
        const v = collect(fs);
        if (v !== undefined) answers[fs.dataset.part] = v;
      }
      if (!Object.keys(answers).length) { status.textContent = t("task.empty"); return; }

      button.disabled = true;
      status.textContent = form.querySelector('[data-kind="code"]') ? t("code.running") : "…";
      try {
        const res = await fetch(task.dataset.checkUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ answers }),
        });
        const data = await res.json();
        if (!res.ok) { status.textContent = data.error || t("task.network_error"); return; }
        for (const [pid, ok] of Object.entries(data.results)) {
          const fs = form.querySelector(`[data-part="${CSS.escape(pid)}"]`);
          if (!fs) continue;
          fs.classList.toggle("is-wrong", !ok);
          if (ok) fs.classList.add("is-solved");
          fs.querySelector("[data-mark]").textContent = ok ? "✓ " + t("task.correct") : "✗ " + t("task.wrong");
        }
        for (const [pid, rep] of Object.entries(data.code || {})) {
          const fs = form.querySelector(`[data-part="${CSS.escape(pid)}"]`);
          if (fs) showReport(fs, rep);
        }
        score.textContent = `${data.solved}/${data.total}`;
        form.querySelector("[data-cheer]").hidden = data.solved !== data.total;
        status.textContent = data.solved === data.total ? t("task.all_done") : (data.saved ? t("task.saved") : "");
      } catch (e) {
        status.textContent = t("task.network_error");
      } finally {
        button.disabled = false;
      }
    });
  }
  // --- ИИ-помощник ---
  // История диалога в sessionStorage (для каждой страницы своя), ответы через /api/ai.
  // «Фокус» — упражнение, о котором вопрос: задача или квиз; выбирается кнопкой у упражнения или
  // автоматически, когда ученик начинает в нём отвечать.
  for (const box of document.querySelectorAll("[data-ai]")) {
    const q = (name) => box.querySelector(`[data-ai-${name}]`);
    const toggle = q("toggle"), panel = q("panel"), log = q("log"), form = q("form"), input = q("input");
    const head = q("head"), focusBox = q("focus"), focusLabel = q("focus-label");
    const storeKey = "fiix-ai:" + box.dataset.aiKey;
    const posKey = "fiix-ai-pos";
    const onTaskPage = Boolean(box.dataset.aiTask);
    const greeting = log.innerHTML;
    let history = [];
    try { history = JSON.parse(sessionStorage.getItem(storeKey) || "[]"); } catch (e) { history = []; }
    if (!Array.isArray(history)) history = [];
    const save = () => { try { sessionStorage.setItem(storeKey, JSON.stringify(history.slice(-40))); } catch (e) { /* ничего */ } };

    const add = (role, text, html) => {
      const el = document.createElement(role === "note" ? "p" : "div");
      el.className = `ai-msg ai-msg-${role}`;
      if (html) el.innerHTML = html;  // HTML собирает сервер из Markdown, сырой HTML модели экранирован
      else el.textContent = text;
      log.appendChild(el);
      log.scrollTop = log.scrollHeight;
      return el;
    };
    for (const m of history) add(m.role, m.content, m.role === "assistant" ? m.html : null);

    // --- перетаскивание за шапку (на узком экране панель на весь экран и не двигается) ---
    const canDrag = () => window.matchMedia("(min-width: 561px)").matches;
    const clamp = (x, y) => {
      const r = panel.getBoundingClientRect();
      return [Math.min(Math.max(0, x), Math.max(0, window.innerWidth - r.width)),
              Math.min(Math.max(0, y), Math.max(0, window.innerHeight - r.height))];
    };
    const place = (x, y) => {
      [x, y] = clamp(x, y);
      panel.style.left = `${x}px`; panel.style.top = `${y}px`;
      panel.classList.add("is-moved");
      return [x, y];
    };
    const resetPos = () => {
      panel.classList.remove("is-moved"); panel.style.left = ""; panel.style.top = "";
      try { localStorage.removeItem(posKey); } catch (e) { /* ничего */ }
    };
    const restorePos = () => {
      if (!canDrag()) { panel.classList.remove("is-moved"); panel.style.left = ""; panel.style.top = ""; return; }
      let pos = null;
      try { pos = JSON.parse(localStorage.getItem(posKey) || "null"); } catch (e) { pos = null; }
      if (Array.isArray(pos)) place(pos[0], pos[1]);
    };
    let drag = null;
    head.addEventListener("pointerdown", (ev) => {
      if (!canDrag() || ev.button !== 0 || ev.target.closest("button")) return;
      const r = panel.getBoundingClientRect();
      drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top, id: ev.pointerId };
      head.setPointerCapture(ev.pointerId);
      panel.classList.add("is-dragging");
      ev.preventDefault();
    });
    head.addEventListener("pointermove", (ev) => {
      if (drag && ev.pointerId === drag.id) place(ev.clientX - drag.dx, ev.clientY - drag.dy);
    });
    const endDrag = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      drag = null;
      panel.classList.remove("is-dragging");
      const r = panel.getBoundingClientRect();
      try { localStorage.setItem(posKey, JSON.stringify([Math.round(r.left), Math.round(r.top)])); } catch (e) { /* ничего */ }
    };
    head.addEventListener("pointerup", endDrag);
    head.addEventListener("pointercancel", endDrag);
    head.addEventListener("dblclick", (ev) => { if (!ev.target.closest("button")) resetPos(); });
    window.addEventListener("resize", () => {
      if (panel.hidden) return;
      if (!canDrag()) restorePos();
      else if (panel.classList.contains("is-moved")) place(parseFloat(panel.style.left), parseFloat(panel.style.top));
    });

    const setOpen = (open) => {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      box.classList.toggle("is-open", open);
      if (open) { restorePos(); log.scrollTop = log.scrollHeight; input?.focus(); }
    };
    toggle.addEventListener("click", () => setOpen(panel.hidden));
    q("close").addEventListener("click", () => { setOpen(false); toggle.focus(); });
    panel.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { setOpen(false); toggle.focus(); } });

    // --- о каком упражнении вопрос ---
    const pageTask = onTaskPage ? document.querySelector("[data-task]") : null;
    let focus = pageTask ? { el: pageTask, part: null } : null;
    const labelOf = (f) => {
      if (!f) return "";
      if (f.el.matches("[data-quiz]")) return `${t("quiz.label")} ${f.el.dataset.quizNo}`;
      const title = f.el.dataset.taskTitle || t("task.kicker");
      return f.part ? `${title} · ${f.part}` : title;
    };
    const showFocus = () => {
      if (!focusBox) return;
      focusBox.hidden = !focus;
      focusLabel.textContent = labelOf(focus);
      q("focus-clear").hidden = onTaskPage;
    };
    const setFocus = (el, part) => {
      const changed = !focus || focus.el !== el || focus.part !== part;
      focus = el ? { el, part: part || null } : (pageTask ? { el: pageTask, part: null } : null);
      showFocus();
      if (changed && focus && history.some((m) => m.role !== "note")) {
        history.push({ role: "note", content: "→ " + labelOf(focus) });
        add("note", "→ " + labelOf(focus));
        save();
      }
    };
    q("focus-clear")?.addEventListener("click", () => { focus = null; showFocus(); input?.focus(); });
    showFocus();

    const exercises = document.querySelectorAll("main [data-task], main [data-quiz]");
    for (const ex of exercises) {
      const isQuiz = ex.matches("[data-quiz]");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-small ai-ask";
      btn.textContent = t("ai.ask");
      btn.addEventListener("click", () => { setFocus(ex, null); setOpen(true); });
      const spot = isQuiz ? ex.querySelector(".quiz-actions") : ex.querySelector(".task-head");
      (spot || ex).appendChild(btn);
      // начал отвечать: это упражнение и (для задачи) эта часть становятся фокусом
      const follow = (ev) => {
        if (!ev.target.matches("input, textarea, select")) return;
        const part = isQuiz ? null : ev.target.closest("[data-part]")?.dataset.part;
        setFocus(ex, part);
      };
      ex.addEventListener("focusin", follow);
      ex.addEventListener("change", follow);  // Safari не фокусирует radio/checkbox по клику
    }

    const focusPayload = () => {
      if (!focus) return null;
      const el = focus.el;
      if (el.matches("[data-quiz]")) {
        const picked = [...el.querySelectorAll(".quiz-option input")].map((inp, i) => (inp.checked ? i : -1)).filter((i) => i >= 0);
        return { type: "quiz", no: Number(el.dataset.quizNo), picked };
      }
      const answers = {};
      for (const fs of el.querySelectorAll("[data-part]")) {
        const v = collect(fs);
        if (v !== undefined) answers[fs.dataset.part] = v;
      }
      return { type: "task", id: el.dataset.taskId, part: focus.part, answers, page: onTaskPage ? "task" : "unit" };
    };

    if (!form) continue;

    q("clear").addEventListener("click", () => {
      history = []; save(); log.innerHTML = greeting;
      if (!busy) mood("face");
      if (!onTaskPage) { focus = null; showFocus(); }
      input.focus();
    });
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); form.requestSubmit(); }
    });

    // маскот в шапке: обычный вид, думает над ответом, ошибка
    const mood = (pose) => { q("mascot").className = `mascot mascot-${pose}`; };
    let busy = false;
    const fail = (wait, text, message) => {
      mood("oops");
      history.pop();  // неотвеченный вопрос не храним: его можно задать снова
      wait.textContent = message || t("ai.error");
      wait.classList.replace("is-pending", "is-error");
      input.value = text;
    };
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const text = input.value.trim();
      if (!text || busy) return;
      busy = true;
      input.value = "";
      history.push({ role: "user", content: text });
      add("user", text);
      const wait = add("assistant", t("ai.thinking"));
      wait.classList.add("is-pending");
      mood("think");
      try {
        const messages = history.filter((m) => m.role !== "note").slice(-12).map(({ role, content }) => ({ role, content }));
        const res = await fetch(box.dataset.aiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ messages, focus: focusPayload() }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.reply) {
          fail(wait, text, data.error);
        } else {
          history.push({ role: "assistant", content: data.reply, html: data.html });
          wait.classList.remove("is-pending");
          mood("face");
          if (data.html) wait.innerHTML = data.html; else wait.textContent = data.reply;
        }
        save();
      } catch (e) {
        fail(wait, text);
      } finally {
        busy = false;
        log.scrollTop = log.scrollHeight;
      }
    });
  }

  // --- быстрое чтение: первые 1–3 буквы слова жирным, остальное тоньше ---
  // Текстовый узел заменяется на <span class="fread">…<b>на</b>чало…</span>; при выключении span снова становится текстом.
  // Код, поля ввода, кнопки, заголовки, формулы и тренажёры не трогаем.
  const FR_SKIP = "code, pre, kbd, samp, script, style, textarea, input, select, option, svg, math, " +
                  "h1, h2, h3, h4, h5, h6, b, strong, th, .btn, .linklike, .trainer, .quiz-label, .card-side, " +
                  "[contenteditable], .fread, .fr";
  const FR_WORD = /[\p{L}\p{M}]+/gu;
  const frHead = (n) => (n <= 3 ? 1 : n <= 6 ? 2 : 3);
  const frMain = document.getElementById("main");

  const frText = (node) => {
    const text = node.nodeValue;
    if (!text.trim() || !node.parentElement || node.parentElement.closest(FR_SKIP)) return;
    const span = document.createElement("span");
    span.className = "fread";
    let last = 0;
    for (const m of text.matchAll(FR_WORD)) {
      // считаем буквы, а не кодовые единицы, чтобы не разрезать диакритику
      const letters = [...m[0]];
      const head = letters.slice(0, frHead(letters.length)).join("");
      span.append(text.slice(last, m.index));
      const b = document.createElement("b");
      b.textContent = head;
      span.append(b, m[0].slice(head.length));
      last = m.index + m[0].length;
    }
    if (last === 0) return;  // ни одного слова: только цифры и знаки
    span.append(text.slice(last));
    node.replaceWith(span);
  };
  const frApply = (scope) => {
    if (scope.nodeType === Node.TEXT_NODE) { frText(scope); return; }
    if (scope.nodeType !== Node.ELEMENT_NODE || scope.closest(FR_SKIP)) return;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(frText);
  };
  const frClear = () => {
    for (const span of frMain.querySelectorAll(".fread")) {
      const parent = span.parentNode;
      span.replaceWith(span.textContent);
      parent.normalize();
    }
  };
  // текст, который появляется позже (результаты проверки, карточки, ответы помощника)
  const frObserver = new MutationObserver((records) => {
    frObserver.disconnect();
    for (const r of records) r.addedNodes.forEach((n) => { if (n.isConnected) frApply(n); });
    frObserver.observe(frMain, { childList: true, subtree: true });
  });
  const frSync = () => {
    if (!frMain) return;
    frObserver.disconnect();
    frClear();
    if (root.dataset.font !== "fast") return;
    frApply(frMain);
    frObserver.observe(frMain, { childList: true, subtree: true });
  };
  document.addEventListener("fiix:font", frSync);
  frSync();
})();
