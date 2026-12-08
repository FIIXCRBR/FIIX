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
    if (kind === "text") {
      const v = fieldset.querySelector("input").value;
      return v.trim() === "" ? undefined : v;
    }
    const checked = [...fieldset.querySelectorAll("input:checked")].map((i) => i.value);
    if (kind === "multi") return checked.length ? checked : undefined;
    return checked[0];
  };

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
      status.textContent = "…";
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
        score.textContent = `${data.solved}/${data.total}`;
        status.textContent = data.solved === data.total ? t("task.all_done") : (data.saved ? t("task.saved") : "");
      } catch (e) {
        status.textContent = t("task.network_error");
      } finally {
        button.disabled = false;
      }
    });
  }
  // --- ИИ-помощник: история диалога в sessionStorage (для каждой страницы своя), ответы через /api/ai ---
  for (const box of document.querySelectorAll("[data-ai]")) {
    const q = (name) => box.querySelector(`[data-ai-${name}]`);
    const toggle = q("toggle"), panel = q("panel"), log = q("log"), form = q("form"), input = q("input");
    const storeKey = "fiix-ai:" + box.dataset.aiKey;
    const greeting = log.innerHTML;
    let history = [];
    try { history = JSON.parse(sessionStorage.getItem(storeKey) || "[]"); } catch (e) { history = []; }
    const save = () => { try { sessionStorage.setItem(storeKey, JSON.stringify(history.slice(-30))); } catch (e) { /* ничего */ } };

    const add = (role, text) => {
      const p = document.createElement("p");
      p.className = `ai-msg ai-msg-${role}`;
      p.textContent = text;
      log.appendChild(p);
      log.scrollTop = log.scrollHeight;
      return p;
    };
    for (const m of history) add(m.role, m.content);

    const setOpen = (open) => {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      box.classList.toggle("is-open", open);
      if (open) { log.scrollTop = log.scrollHeight; input?.focus(); }
    };
    toggle.addEventListener("click", () => setOpen(panel.hidden));
    q("close").addEventListener("click", () => { setOpen(false); toggle.focus(); });
    panel.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { setOpen(false); toggle.focus(); } });
    if (!form) continue;

    q("clear").addEventListener("click", () => { history = []; save(); log.innerHTML = greeting; input.focus(); });
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); form.requestSubmit(); }
    });

    // текущие ответы ученика в задаче на странице (чтобы ИИ мог их прокомментировать)
    const currentAnswers = () => {
      const answers = {};
      const taskEl = document.querySelector("[data-task]");
      if (!box.dataset.aiTask || !taskEl) return answers;
      for (const fs of taskEl.querySelectorAll("[data-part]")) {
        const v = collect(fs);
        if (v !== undefined) answers[fs.dataset.part] = v;
      }
      return answers;
    };

    let busy = false;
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
      try {
        const res = await fetch(box.dataset.aiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ messages: history.slice(-12), task: box.dataset.aiTask || null, answers: currentAnswers() }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.reply) {
          history.pop();  // неотвеченный вопрос не храним: его можно задать снова
          wait.textContent = data.error || t("ai.error");
          wait.classList.replace("is-pending", "is-error");
          input.value = text;
        } else {
          history.push({ role: "assistant", content: data.reply });
          wait.textContent = data.reply;
          wait.classList.remove("is-pending");
        }
        save();
      } catch (e) {
        history.pop();
        wait.textContent = t("ai.error");
        wait.classList.replace("is-pending", "is-error");
        input.value = text;
      } finally {
        busy = false;
        log.scrollTop = log.scrollHeight;
      }
    });
  }
})();
