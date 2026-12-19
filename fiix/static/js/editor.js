// FIIX: поведение редактора кода в textarea, как в обычной IDE:
// автоотступ по Enter, Tab/Shift+Tab по блоку, автозакрытие скобок и кавычек,
// перешагивание закрывающего символа, Backspace по паре и по отступу, Ctrl+/ комментарий.
// Правки идут через execCommand("insertText"), чтобы работал Ctrl+Z.
(() => {
  "use strict";
  const IND = "    ";
  const PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
  const CLOSERS = new Set([")", "]", "}"]);

  // заменяет [start, end) на text и ставит выделение [selStart, selEnd]
  function edit(area, start, end, text, selStart, selEnd = selStart) {
    area.focus();
    area.setSelectionRange(start, end);
    const ok = text === ""
      ? (start === end || document.execCommand("delete", false))
      : document.execCommand("insertText", false, text);
    if (!ok) {
      area.setRangeText(text, start, end, "end");
      area.dispatchEvent(new Event("input", { bubbles: true }));
    }
    area.setSelectionRange(selStart, selEnd);
  }

  const lineStart = (v, pos) => v.lastIndexOf("\n", pos - 1) + 1;
  const lineEnd = (v, pos) => { const i = v.indexOf("\n", pos); return i < 0 ? v.length : i; };
  const leading = (s) => s.match(/^[ \t]*/)[0];

  // строки, которых касается выделение: [from, to)
  function selectedLines(area) {
    const v = area.value;
    const { selectionStart: s } = area;
    let e = area.selectionEnd;
    if (e > s && v[e - 1] === "\n") e -= 1; // выделение до начала следующей строки её не захватывает
    return [lineStart(v, s), lineEnd(v, e)];
  }

  // меняет каждую строку блока функцией fn, выделение сохраняет на тех же местах
  function mapLines(area, fn) {
    const v = area.value;
    const { selectionStart: s, selectionEnd: e } = area;
    const [from, to] = selectedLines(area);
    const lines = v.slice(from, to).split("\n");
    const out = lines.map(fn);
    const delta0 = out[0].length - lines[0].length;
    // курсор не уходит левее начала строки
    const newS = Math.max(from, s + delta0);
    let total = 0;
    for (let i = 0; i < lines.length; i++) total += out[i].length - lines[i].length;
    const newE = s === e ? newS : e + total;
    edit(area, from, to, out.join("\n"), newS, Math.max(newS, newE));
  }

  const indentLine = (l) => (l.trim() === "" ? l : IND + l);
  const outdentLine = (l) => l.replace(/^(?: {1,4}|\t)/, "");

  function toggleComment(area) {
    const [from, to] = selectedLines(area);
    const lines = area.value.slice(from, to).split("\n");
    const code = lines.filter((l) => l.trim() !== "");
    if (!code.length) return;
    const uncomment = code.every((l) => /^\s*\/\//.test(l));
    if (uncomment) {
      mapLines(area, (l) => l.replace(/^(\s*)\/\/ ?/, "$1"));
    } else {
      const col = Math.min(...code.map((l) => leading(l).length));
      mapLines(area, (l) => (l.trim() === "" ? l : l.slice(0, col) + "// " + l.slice(col)));
    }
  }

  function onKeyDown(area, ev) {
    if (ev.isComposing || ev.defaultPrevented) return;
    const v = area.value;
    const s = area.selectionStart, e = area.selectionEnd;
    const before = v[s - 1] || "", after = v[e] || "";
    const mod = ev.ctrlKey || ev.metaKey;

    if (mod && !ev.altKey && (ev.key === "/" || ev.code === "Slash")) {
      ev.preventDefault();
      toggleComment(area);
      return;
    }
    if (mod || ev.altKey) return;

    if (ev.key === "Escape") { area.dataset.tabExit = "1"; return; }
    if (ev.key === "Tab") {
      // Esc, potom Tab: Tab funguje ako bežne (prechod na ďalší prvok)
      if (area.dataset.tabExit) { delete area.dataset.tabExit; return; }
      ev.preventDefault();
      const multi = v.slice(s, e).includes("\n");
      if (ev.shiftKey) mapLines(area, outdentLine);
      else if (multi) mapLines(area, indentLine);
      else {
        const col = s - lineStart(v, s);
        const pad = " ".repeat(IND.length - (col % IND.length));
        edit(area, s, e, pad, s + pad.length);
      }
      return;
    }
    delete area.dataset.tabExit;

    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      const ls = lineStart(v, s);
      const base = leading(v.slice(ls, s));
      const prev = v.slice(ls, s).trimEnd().slice(-1);
      const next = v.slice(e, lineEnd(v, e)).trimStart()[0] || "";
      const opens = prev === "{" || prev === "(" || prev === "[";
      // medzery pred kurzorom na konci riadku sa zahodia
      let cut = s;
      while (cut > ls && (v[cut - 1] === " " || v[cut - 1] === "\t")) cut--;
      if (cut === ls) cut = s; // prázdny riadok s odsadením nechávame tak
      let skip = e;
      while (v[skip] === " " || v[skip] === "\t") skip++;
      if (opens && next === PAIRS[prev]) {
        // {|} → blok s kurzorom v strede
        const text = "\n" + base + IND + "\n" + base;
        edit(area, cut, skip, text, cut + 1 + base.length + IND.length);
      } else {
        const text = "\n" + base + (opens ? IND : "");
        edit(area, cut, skip, text, cut + text.length);
      }
      return;
    }

    if (ev.key === "Backspace" && s === e && s > 0) {
      if (PAIRS[before] && PAIRS[before] === after) {
        ev.preventDefault();
        edit(area, s - 1, s + 1, "", s - 1);
        return;
      }
      const ls = lineStart(v, s);
      const head = v.slice(ls, s);
      if (head.length && /^ +$/.test(head)) {
        ev.preventDefault();
        const drop = head.length % IND.length || IND.length;
        edit(area, s - drop, s, "", s - drop);
      }
      return;
    }

    if (ev.key.length !== 1) return;
    const ch = ev.key;

    // preskočenie zatváracieho znaku, ktorý už stojí za kurzorom
    if (s === e && ch === after && (CLOSERS.has(ch) || ch === '"' || ch === "'")) {
      ev.preventDefault();
      area.setSelectionRange(s + 1, s + 1);
      return;
    }

    // } na prázdnom riadku: o úroveň menej
    if (ch === "}" && s === e) {
      const ls = lineStart(v, s);
      const head = v.slice(ls, s);
      if (head.length && /^ +$/.test(head)) {
        ev.preventDefault();
        const keep = head.slice(0, Math.max(0, head.length - IND.length));
        const le = lineEnd(v, s);
        const nextLine = v.slice(le + 1, lineEnd(v, le + 1));
        if (v.slice(s, le).trim() === "" && le < v.length && nextLine === keep + "}") {
          // pod kurzorom už stojí automaticky doplnená }: prázdny riadok zmizne, kurzor ide za ňu
          const close = le + 1 + keep.length + 1;
          edit(area, ls, le + 1, "", close - (le + 1 - ls));
          return;
        }
        edit(area, ls, s, keep + "}", ls + keep.length + 1);
        return;
      }
    }

    if (!PAIRS[ch]) return;
    const close = PAIRS[ch];
    if (s !== e) {
      // obalenie výberu
      ev.preventDefault();
      const inner = v.slice(s, e);
      edit(area, s, e, ch + inner + close, s + 1, s + 1 + inner.length);
      return;
    }
    if (ch === '"' || ch === "'") {
      // nie za písmenom, číslom ani \ (napr. don't, '\'')
      if (/[\w\\]/.test(before)) return;
    }
    // pár len vtedy, keď za kurzorom nič nestojí alebo stojí oddeľovač
    if (after && !/[\s)\]};,]/.test(after)) return;
    ev.preventDefault();
    edit(area, s, e, ch + close, s + 1);
  }

  function attach(area) {
    if (area.dataset.editor) return;
    area.dataset.editor = "1";
    area.addEventListener("keydown", (ev) => onKeyDown(area, ev));
    area.addEventListener("blur", () => { delete area.dataset.tabExit; });
  }

  window.FiixEditor = { attach };
})();
