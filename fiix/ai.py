"""ИИ-помощник: подсказки к уроку или задаче через OpenAI-совместимый API (по умолчанию NVIDIA).

Ключ API читается из конфига (config.local.json: "AI_API_KEY") и в браузер не попадает. Модель получает
текст урока или условие задачи, части с вариантами и разбор (он и так виден на странице по кнопке), но
не правильные ответы из task.yaml: они остаются только на сервере (answers.py).
"""
import json
import re
import urllib.error
import urllib.request

from markdown_it import MarkdownIt

from .i18n import LANG_NAMES, loc
from .lesson import parse_quiz, quiz_bodies

MAX_MESSAGES = 12          # сколько последних реплик диалога уходит модели
MAX_MESSAGE_CHARS = 1500   # длина одной реплики ученика
MAX_CONTEXT_CHARS = 12000  # урок/задача в системной подсказке
MAX_ANSWER_CHARS = 300     # текущий ответ ученика в одной части
MAX_CODE_CHARS = 4000      # текущий код ученика в части kind: code

TASK_MARK = re.compile(r"^::: task (\S+)\s*$", re.M)


class AIError(Exception):
    pass


def enabled(config):
    return bool(config.get("AI_API_KEY"))


def _cut(text, limit):
    text = str(text or "").strip()
    return text if len(text) <= limit else text[:limit] + "\n[…]"


def _task_text(task, lang, answers=None, part_id=None):
    lines = [f"Task: {loc(task.title, lang)}"]
    statement = task.statement(lang)
    if statement:
        lines.append(statement.body.strip())
    for part in task.parts:
        mark = "  <-- the student is asking about this part" if part["id"] == part_id else ""
        line = f"- part {part['id']} ({part['kind']}): {loc(part.get('prompt', ''), lang)}{mark}"
        if part.get("options"):
            line += " | options: " + ", ".join(map(str, part["options"]))
        given = (answers or {}).get(part["id"])
        if given not in (None, "", []):
            given = ", ".join(map(str, given)) if isinstance(given, list) else str(given)
            limit = MAX_CODE_CHARS if part["kind"] == "code" else MAX_ANSWER_CHARS
            line += f" | student's current answer: {_cut(given, limit)}"
        lines.append(line)
    solution = task.solution(lang)
    if solution:
        lines.append("Worked solution (the student can open it on the page):\n" + solution.body.strip())
    return "\n".join(lines)


def lesson_context(catalog, subject, unit, lang):
    lesson = unit.lesson(lang)
    body = lesson.body if lesson else ""

    def embed(m):
        task = catalog.task(subject.id, m.group(1))
        return _task_text(task, lang) if task else ""

    body = TASK_MARK.sub(embed, body)
    return (f"The student is reading the lesson \"{loc(unit.title, lang)}\" "
            f"(subject: {loc(subject.title, lang)}).\n\nLesson text:\n{body}")


def task_context(subject, unit, task, lang, answers=None, part_id=None):
    return (f"The student is working on a task from the unit \"{loc(unit.title, lang)}\" "
            f"(subject: {loc(subject.title, lang)}).\n\n{_task_text(task, lang, answers, part_id)}")


def quiz_text(unit, number, lang, picked=None):
    """Вопрос ::: quiz номер number (как data-quiz-no) без пометок правильных вариантов и без объяснения."""
    lesson = unit.lesson(lang)
    bodies = quiz_bodies(lesson.body if lesson else "")
    if not 1 <= number <= len(bodies):
        return None
    question, options, _explain = parse_quiz(bodies[number - 1])
    picked = {int(i) for i in (picked or []) if isinstance(i, int) or str(i).isdigit()}
    lines = [f"Quiz question {number} from the lesson:", question,
             "Options" + (" (more than one may be correct)" if sum(ok for ok, _ in options) > 1 else "") + ":"]
    for i, (_ok, text) in enumerate(options):
        lines.append(f"{i + 1}. {text}" + ("  <-- the student picked this" if i in picked else ""))
    return "\n".join(lines)


def focused_context(lesson_ctx, exercise):
    """Контекст урока с выбранным упражнением: упражнение первым, чтобы не обрезалось."""
    return ("The student's question is about this exercise (focus on it):\n" + exercise +
            "\n\n---\nFor reference, the whole page:\n" + lesson_ctx)


def system_prompt(context, lang):
    return (
        "You are a patient tutor on a study website. Help the student understand and solve the material "
        "below by themselves.\n"
        "Rules:\n"
        "- Give hints, guiding questions and explanations of the rule. Do not give the final answer to a task "
        "part straight away; if the student asks for it, first give a hint and encourage them to try.\n"
        "- If the student shows their answer, say whether the reasoning is on the right track and why.\n"
        "- Stay on the topic of this material; politely decline unrelated requests.\n"
        "- Do not invent facts that are not supported by the material; say so if you are unsure.\n"
        f"- Answer in {LANG_NAMES.get(lang, lang)}, briefly (a few sentences). You may use simple Markdown: "
        "**bold**, *italics*, short lists, `code`.\n\n"
        "Material:\n" + _cut(context, MAX_CONTEXT_CHARS)
    )


def clean_history(raw):
    """Реплики из браузера -> [{role, content}], последней должна быть реплика ученика."""
    if not isinstance(raw, list):
        return []
    out = []
    for item in raw[-MAX_MESSAGES:]:
        if not isinstance(item, dict) or item.get("role") not in ("user", "assistant"):
            continue
        content = item.get("content")
        if not isinstance(content, str) or not content.strip():
            continue
        out.append({"role": item["role"], "content": _cut(content, MAX_MESSAGE_CHARS)})
    while out and out[0]["role"] != "user":
        out.pop(0)
    if not out or out[-1]["role"] != "user":
        return []
    return out


def _post(url, payload, api_key, timeout):
    req = urllib.request.Request(
        url, data=json.dumps(payload).encode("utf-8"), method="POST",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json",
                 "Accept": "application/json"})
    # urllib берёт прокси из окружения (https_proxy): так работает и на бесплатном PythonAnywhere
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


_md = MarkdownIt("commonmark", {"html": False, "typographer": False}).enable(["table", "strikethrough"])


def reply_html(text):
    """Ответ модели (Markdown) -> HTML; сырой HTML модели экранируется, опасные ссылки markdown-it отбрасывает."""
    return _md.render(text)


def ask(config, system, history):
    payload = {
        "model": config["AI_MODEL"],
        "messages": [{"role": "system", "content": system}] + history,
        "temperature": 0.3,
        "max_tokens": int(config["AI_MAX_TOKENS"]),
        "stream": False,
    }
    extra = config.get("AI_EXTRA_BODY")
    if isinstance(extra, dict):
        payload.update({k: v for k, v in extra.items() if k not in payload})
    url = config["AI_BASE_URL"].rstrip("/") + "/chat/completions"
    try:
        data = _post(url, payload, config["AI_API_KEY"], int(config["AI_TIMEOUT"]))
        reply = data["choices"][0]["message"]["content"]
    except urllib.error.HTTPError as exc:
        raise AIError(f"HTTP {exc.code}: {exc.read()[:300]!r}") from exc
    except (urllib.error.URLError, TimeoutError, OSError, ValueError, KeyError, IndexError, TypeError) as exc:
        raise AIError(repr(exc)) from exc
    reply = (reply or "").strip()
    # рассуждения приходят отдельно (message.reasoning_content, его не берём) или в <think>…</think>:
    # ученику показывается только итоговый ответ
    reply = re.sub(r"<think>.*?</think>", "", reply, flags=re.S)
    reply = re.sub(r"^.*?</think>", "", reply, flags=re.S).strip()  # открывающий тег бывает в шаблоне
    if not reply:
        raise AIError("empty reply")
    return reply
