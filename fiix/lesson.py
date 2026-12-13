"""Рендер урока: Markdown (markdown-it) + блоки `:::`.

    ::: tip / ::: note        выделенный абзац
    ::: solution              раскрывающееся решение
    ::: quiz                  вопрос, варианты `- [ ]` / `- [x]`, объяснение строками `> `
    ::: cards [название]      тренажёр-карточки: строки `лицевая сторона | обратная сторона`
    ::: task <id>             встроенная задача (одна строка, без закрывающего :::)
    ::: audio <файл>          аудиоплеер для файла из папки media/ (одна строка)
    ::: trainer <имя> [k=v]   интерактивный тренажёр (одна строка), имена в TRAINERS
    [[1 2 | 3; 4 5 | 6]]      матрица в строке текста: строки через `;`, `|` отделяет правую часть

Файлы раздела и задачи лежат в их папке media/ и указываются как `media/obrazok.png`; renderer
переписывает такие ссылки в абсолютные (base), чтобы они работали и во встроенных задачах.

Блоки разбираются до Markdown и заменяются метками, поэтому их содержимое не ломает разметку вокруг.
Внутри ``` код-блоков `:::` не трогается. Контент свой, поэтому HTML в Markdown разрешён.
"""
import html
import re

from markdown_it import MarkdownIt

OPEN = re.compile(r"^:::\s*([a-z]+)(?:\s+(.*?))?\s*$")
CLOSE = re.compile(r"^:::\s*$")
FENCE = re.compile(r"^\s*(```|~~~)")
SLOT = "FIIXSLOT{}X"
SLOT_RE = re.compile(r"(?:<p>)?FIIXSLOT(\d+)X(?:</p>)?")
OPTION = re.compile(r"^\s*[-*]\s+\[([ xX])\]\s+(.*)$")
BOXES = ("tip", "note")
SINGLE_LINE = ("task", "audio", "trainer")
from .trainers import TRAINERS
MATRIX = re.compile(r"\[\[(.+?)\]\]")
INLINE_SLOT = "FIIXINL{}X"
INLINE_SLOT_RE = re.compile(r"FIIXINL(\d+)X")
MEDIA_ATTR = re.compile(r'\b(src|href)="(?:\./)?media/')
MEDIA_REF = re.compile(r"(?<![\w/.-])media/([^\s)\"'<>]+)")
MEDIA_EXT = {".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".mp3", ".ogg", ".wav", ".m4a"}


def media_refs(text):
    """Имена файлов из media/, на которые ссылается текст (для проверки контента)."""
    refs = set(MEDIA_REF.findall(text))
    for line in text.splitlines():
        m = OPEN.match(line)
        if m and m.group(1) == "audio" and m.group(2):
            refs.add(_audio_name(m.group(2)))
    return refs


def _audio_name(arg):
    arg = arg.strip()
    return arg[len("media/"):] if arg.startswith("media/") else arg


CODE_HTML = re.compile(r"<(code|pre)\b.*?</\1>", re.S)
TAG = re.compile(r"<[^>]+>")


def stray_asterisks(html_text):
    """Строки готового текста (вне кода), где остались `*`: значит, Markdown-выделение не сработало,
    например `*You**'re ...**` (жирный внутри курсива вплотную к апострофу)."""
    text = TAG.sub("", CODE_HTML.sub("", html_text))
    return [line.strip() for line in text.splitlines() if "*" in line]


class LessonError(ValueError):
    pass


class Renderer:
    def __init__(self, t, embed_task=None, base=None):
        """t — функция перевода UI-строк, embed_task(id) -> HTML встроенной задачи,
        base — URL папки материала (например /english/u1/), к нему приводятся ссылки media/."""
        self.t = t
        self.embed_task = embed_task
        self.base = base
        self.md = MarkdownIt("commonmark", {"html": True, "typographer": False}).enable("table")
        self.slots = []
        self.quiz_no = 0

    def _media(self, html_text):
        if not self.base:
            return html_text
        return MEDIA_ATTR.sub(lambda m: f'{m.group(1)}="{self.base}media/', html_text)

    def render(self, text):
        out = self._media(self.md.render(self._blocks(text)))
        # слоты могут содержать слоты (вложенные блоки), поэтому подставляем до неподвижной точки
        for _ in range(10):
            new = SLOT_RE.sub(lambda m: self.slots[int(m.group(1))], out)
            new = INLINE_SLOT_RE.sub(lambda m: self.slots[int(m.group(1))], new)
            if new == out:
                break
            out = new
        return out

    def _slot(self, html_text):
        self.slots.append(html_text)
        return f"\n\n{SLOT.format(len(self.slots) - 1)}\n\n"

    def _blocks(self, text):
        lines = text.replace("\r\n", "\n").split("\n")
        out, i, fence = [], 0, None
        while i < len(lines):
            line = lines[i]
            f = FENCE.match(line)
            if f:
                fence = None if fence == f.group(1) else (fence or f.group(1))
            m = OPEN.match(line) if fence is None else None
            if not m:
                out.append(self._inline_matrices(line) if fence is None and not f else line)
                i += 1
                continue
            name, arg = m.group(1), (m.group(2) or "").strip()
            if name in SINGLE_LINE:
                single = {"task": self._task, "audio": self._audio, "trainer": self._trainer}[name]
                out.append(self._slot(single(arg)))
                i += 1
                continue
            body, i = self._collect(lines, i + 1, name)
            out.append(self._slot(self._container(name, arg, body)))
        return "\n".join(out)

    def _collect(self, lines, i, name):
        depth, body = 0, []
        while i < len(lines):
            line = lines[i]
            m = OPEN.match(line)
            if m and m.group(1) not in SINGLE_LINE:
                depth += 1
            elif CLOSE.match(line):
                if depth == 0:
                    return "\n".join(body), i + 1
                depth -= 1
            body.append(line)
            i += 1
        raise LessonError(f"blok '::: {name}' nie je uzavretý")

    def _container(self, name, arg, body):
        if name in BOXES:
            return f'<aside class="box box-{name}">{self.render_inner(body)}</aside>'
        if name == "solution":
            summary = html.escape(arg) if arg else self.t("lesson.solution")
            return (f'<details class="solution"><summary>{summary}</summary>'
                    f'<div class="solution-body">{self.render_inner(body)}</div></details>')
        if name == "quiz":
            return self._quiz(body)
        if name == "cards":
            return self._cards(arg, body)
        raise LessonError(f"neznámy blok '::: {name}'")

    def render_inline(self, text):
        """Одна строка без абзаца (подписи, варианты): Markdown inline + матрицы [[...]]."""
        out = self.md.renderInline(self._inline_matrices(text))
        return INLINE_SLOT_RE.sub(lambda m: self.slots[int(m.group(1))], out)

    def render_inner(self, text):
        return self._media(self.md.render(self._blocks(text)))

    def _inline_matrices(self, line):
        """[[...]] вне `кода` -> матрица (HTML через слот, чтобы Markdown её не трогал)."""
        if "[[" not in line:
            return line
        parts = line.split("`")
        for k in range(0, len(parts), 2):
            parts[k] = MATRIX.sub(lambda m: self._inline_slot(matrix_html(m.group(1))), parts[k])
        return "`".join(parts)

    def _inline_slot(self, html_text):
        self.slots.append(html_text)
        return INLINE_SLOT.format(len(self.slots) - 1)

    def _trainer(self, arg):
        name, *opts = arg.split()
        if name not in TRAINERS:
            raise LessonError(f"neznámy tréner '{name}' (známe: {', '.join(TRAINERS)})")
        data = {}
        for opt in opts:
            key, sep, value = opt.partition("=")
            if not sep or not re.fullmatch(r"[a-z]+", key) or not value:
                raise LessonError(f"trainer {name}: parameter '{opt}' nemá tvar kľúč=hodnota")
            data[key] = value
        attrs = "".join(f' data-opt-{k}="{html.escape(v)}"' for k, v in data.items())
        return (f'<div class="trainer" data-trainer="{name}"{attrs}>'
                f'<p class="muted">{self.t("trainer.needs_js")}</p></div>')

    def _audio(self, arg):
        if not arg:
            raise LessonError("'::: audio' bez názvu súboru")
        src = html.escape("media/" + _audio_name(arg))
        return self._media(f'<audio class="audio" controls preload="none" src="{src}"></audio>')

    def _task(self, task_id):
        if not task_id:
            raise LessonError("'::: task' bez id úlohy")
        if self.embed_task is None:
            return f'<p class="muted">[task {html.escape(task_id)}]</p>'
        return self.embed_task(task_id)

    def _quiz(self, body):
        self.quiz_no += 1
        question, options, explain = [], [], []
        for line in body.split("\n"):
            om = OPTION.match(line)
            if om:
                options.append((om.group(1).lower() == "x", om.group(2).strip()))
            elif line.lstrip().startswith(">"):
                explain.append(line.lstrip()[1:].lstrip())
            elif not options:
                question.append(line)
        correct = sum(ok for ok, _ in options)
        if not options or correct == 0:
            raise LessonError("quiz potrebuje možnosti '- [ ]' a aspoň jednu správnu '- [x]'")
        kind = "radio" if correct == 1 else "checkbox"
        name = f"quiz{self.quiz_no}"
        items = "".join(
            f'<li><label class="quiz-option" data-ok="{int(ok)}">'
            f'<input type="{kind}" name="{name}"> <span>{self.md.renderInline(self._inline_matrices(text))}</span></label></li>'
            for ok, text in options
        )
        hint = self.t("quiz.pick_many") if kind == "checkbox" else ""
        explanation = (f'<div class="quiz-explain" hidden>{self.render_inner(chr(10).join(explain))}</div>'
                       if explain else "")
        return self._media(f'<section class="quiz" data-quiz data-quiz-no="{self.quiz_no}">'
                f'<div class="quiz-label">{self.t("quiz.label")}</div>'
                f'<div class="quiz-question">{self.render_inner(chr(10).join(question))}</div>'
                f'{f"<p class=quiz-hint>{hint}</p>" if hint else ""}'
                f'<ul class="quiz-options">{items}</ul>'
                f'<div class="quiz-actions"><button type="button" class="btn" data-quiz-check>'
                f'{self.t("quiz.check")}</button><span class="quiz-result" aria-live="polite"></span></div>'
                f'{explanation}</section>')


    def _cards(self, title, body):
        pairs = []
        for line in body.split("\n"):
            if not line.strip():
                continue
            front, sep, back = line.partition(" | ")
            if not sep or not front.strip() or not back.strip():
                raise LessonError(f"cards: riadok '{line.strip()}' nemá tvar 'predná strana | zadná strana'")
            pairs.append((front.strip(), back.strip()))
        if not pairs:
            raise LessonError("cards: blok neobsahuje žiadne karty")
        inline = self.md.renderInline
        items = "".join(f'<li><span class="card-front">{inline(f)}</span>'
                        f'<span class="card-back">{inline(b)}</span></li>' for f, b in pairs)
        label = self.t("cards.label") + (f" · {html.escape(title)}" if title else "") + f" · {len(pairs)}"
        btn = lambda act, key, cls="btn btn-small": (
            f'<button type="button" class="{cls}" data-cards-{act}>{self.t(key)}</button>')
        stage = (f'<div class="cards-stage" hidden>'
                 f'<button type="button" class="card" data-cards-card aria-live="polite">'
                 f'<span class="card-side" data-cards-side></span><span class="card-text" data-cards-text></span>'
                 f'<span class="card-hint">{self.t("cards.flip")}</span></button>'
                 f'<div class="cards-actions">{btn("again", "cards.again")}{btn("know", "cards.know", "btn btn-primary btn-small")}'
                 f'<span class="cards-count" data-cards-count></span></div>'
                 f'<div class="cards-tools">{btn("shuffle", "cards.shuffle")}{btn("reverse", "cards.reverse")}'
                 f'{btn("restart", "cards.restart")}</div>'
                 f'<p class="cards-done" data-cards-done hidden>{self.t("cards.done")}</p></div>')
        return self._media(f'<section class="cards" data-cards data-front-label="{html.escape(self.t("cards.front"))}"'
                           f' data-back-label="{html.escape(self.t("cards.back"))}">'
                           f'<div class="quiz-label">{label}</div>'
                           f'<ol class="cards-list">{items}</ol>{stage}</section>')

def _cell(text):
    """Ячейка матрицы: минус как −, дробь a/b как маленькая дробь."""
    text = text.replace("-", "−")
    m = re.fullmatch(r"(−?)([^/\s]+)/([^/\s]+)", text)
    if m:
        return (f'{m.group(1)}<span class="fr"><span>{html.escape(m.group(2))}</span>'
                f'<span>{html.escape(m.group(3))}</span></span>')
    return html.escape(text)


def matrix_html(body):
    rows = [r.split() for r in body.split(";")]
    rows = [r for r in rows if r]
    if not rows:
        raise LessonError("matica [[ ]] je prázdna")
    bar = None
    grid = []
    for r in rows:
        cells = [c for c in r if c != "|"]
        if "|" in r:
            pos = r.index("|")
            if bar not in (None, pos):
                raise LessonError(f"matica [[{body}]]: zvislá čiara nie je v každom riadku na rovnakom mieste")
            bar = pos
        grid.append(cells)
    cols = len(grid[0])
    if any(len(r) != cols for r in grid):
        raise LessonError(f"matica [[{body}]]: riadky majú rôzny počet prvkov")
    cells = "".join(
        f'<span class="mx-c{" mx-bar" if bar is not None and j == bar else ""}">{_cell(c)}</span>'
        for r in grid for j, c in enumerate(r))
    return f'<span class="mx" role="math" style="--mx-cols:{cols}">{cells}</span>'


TRAINER_RE = re.compile(r'data-trainer="([a-z0-9-]+)"')


def trainers_in(*html_parts):
    """Имена тренажёров в готовом HTML (по порядку, без повторов) — какие скрипты подключить."""
    names = []
    for part in html_parts:
        for name in TRAINER_RE.findall(str(part or "")):
            if name not in names:
                names.append(name)
        # obrázky grafov zo staršieho projektu (<div class="tgw">…) kreslí ten istý skript
        if 'class="tgw' in str(part or "") and "graf" not in names:
            names.append("graf")
    return names


class _QuizCollector(Renderer):
    """Проходит урок тем же разбором, что и render, и запоминает тела квизов по порядку (номер = data-quiz-no)."""

    def __init__(self):
        super().__init__(lambda key, **kw: key)
        self.quizzes = []

    def _quiz(self, body):
        self.quizzes.append(body)
        return ""


def quiz_bodies(text):
    """Тексты блоков ::: quiz урока в порядке номеров data-quiz-no (с 1)."""
    collector = _QuizCollector()
    try:
        collector.render(text or "")
    except LessonError:
        return []
    return collector.quizzes


def parse_quiz(body):
    """(вопрос, [(верно?, текст варианта)], объяснение) из тела ::: quiz."""
    question, options, explain = [], [], []
    for line in body.split("\n"):
        om = OPTION.match(line)
        if om:
            options.append((om.group(1).lower() == "x", om.group(2).strip()))
        elif line.lstrip().startswith(">"):
            explain.append(line.lstrip()[1:].lstrip())
        elif not options:
            question.append(line)
    return "\n".join(question).strip(), options, "\n".join(explain).strip()


def render_markdown(text, t, embed_task=None, base=None):
    return Renderer(t, embed_task, base).render(text)
