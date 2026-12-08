"""Страницы: / , /<subj>/ , /<subj>/<unit>/ , /<subj>/<unit>/<task>/ , файлы media/ и API проверки ответов."""
from pathlib import Path

from flask import (Blueprint, abort, current_app, g, get_template_attribute, make_response, redirect,
                   render_template, request, send_from_directory, url_for)
from markupsafe import Markup

from . import ai, progress
from .answers import check_part, expected_answers
from .auth import RateLimiter, check_csrf, json_error, safe_next
from .content import content_signature, load_catalog
from .i18n import LANGS, current_lang, t
from .lesson import MEDIA_EXT, render_markdown

bp = Blueprint("main", __name__)
check_limiter = RateLimiter()
ai_minute_limiter = RateLimiter()
ai_day_limiter = RateLimiter(window=24 * 3600)


def catalog():
    """Каталог контента; перечитывается, когда меняются файлы в content/."""
    root = current_app.config["CONTENT_DIR"]
    cache = current_app.extensions.setdefault("fiix", {})
    sig = content_signature(root)
    if cache.get("sig") != sig or "catalog" not in cache:
        cache["catalog"] = load_catalog(root)
        cache["sig"] = sig
    return cache["catalog"]


def solved():
    if "solved" not in g:
        g.solved = progress.solved_parts(g.user["id"] if g.user else None)
    return g.solved


def localized_md(text_obj, base, embed_task=None):
    """Text из content.read_localized -> HTML; base — URL папки, от которого считаются ссылки media/."""
    if text_obj is None:
        return None
    return Markup(render_markdown(text_obj.body, t, embed_task, base))


def task_view(task):
    lang = current_lang()
    statement = task.statement(lang)
    done = solved().get(task.key, set())
    base = url_for("main.task", subj_id=task.subject, unit_id=task.unit, task_id=task.id)
    return {
        "task": task,
        "statement": localized_md(statement, base),
        "statement_text": statement,
        "solution": localized_md(task.solution(lang), base),
        "solved": done,
        "score": len(done & {p["id"] for p in task.parts}),
    }


def _find(subj_id, unit_id=None):
    subj = catalog().subject(subj_id)
    if subj is None:
        abort(404)
    if unit_id is None:
        return subj, None
    unit = subj.unit(unit_id)
    if unit is None:
        abort(404)
    return subj, unit


@bp.route("/")
def index():
    cat = catalog()
    stats = {}
    for subj in cat.subjects:
        tasks = [task for u in subj.units for task in u.tasks + u.embedded]
        stats[subj.id] = progress.summarize(tasks, solved())
    return render_template("index.html", subjects=cat.subjects, stats=stats)


@bp.route("/<subj_id>/")
def subject(subj_id):
    subj, _ = _find(subj_id)
    stats = {u.id: progress.summarize(u.tasks + u.embedded, solved()) for u in subj.units}
    return render_template("subject.html", subject=subj, stats=stats)


@bp.route("/<subj_id>/<unit_id>/")
def unit(subj_id, unit_id):
    subj, unit = _find(subj_id, unit_id)
    lang = current_lang()
    task_form = get_template_attribute("_task.html", "task_form")

    def embed(task_id):
        task = catalog().task(subj.id, task_id)
        if task is None or task.unit != unit.id:
            return f'<p class="flash flash-error">task {task_id}?</p>'
        return str(task_form(task_view(task), embedded=True))

    lesson_text = unit.lesson(lang)
    lesson_html = localized_md(lesson_text, url_for("main.unit", subj_id=subj.id, unit_id=unit.id), embed)
    stats = progress.summarize(unit.tasks + unit.embedded, solved())
    scores = {task.key: progress.summarize([task], solved())[0] for task in unit.tasks}
    return render_template("unit.html", subject=subj, unit=unit, lesson=lesson_html, lesson_text=lesson_text,
                           stats=stats, scores=scores)


@bp.route("/<subj_id>/<unit_id>/<task_id>/")
def task(subj_id, unit_id, task_id):
    subj, unit = _find(subj_id, unit_id)
    task = catalog().task(subj.id, task_id)
    if task is None or task.unit != unit.id:
        abort(404)
    return render_template("task.html", subject=subj, unit=unit, **task_view(task))


def _send_media(folder, filename):
    if Path(filename).suffix.lower() not in MEDIA_EXT:
        abort(404)
    return send_from_directory(folder / "media", filename, max_age=3600)


@bp.route("/<subj_id>/<unit_id>/media/<path:filename>")
def unit_media(subj_id, unit_id, filename):
    _subj, unit = _find(subj_id, unit_id)
    return _send_media(unit.dir, filename)


@bp.route("/<subj_id>/<unit_id>/<task_id>/media/<path:filename>")
def task_media(subj_id, unit_id, task_id, filename):
    subj, unit = _find(subj_id, unit_id)
    task = catalog().task(subj.id, task_id)
    if task is None or task.unit != unit.id:
        abort(404)
    return _send_media(task.dir, filename)


@bp.post("/api/check/<subj_id>/<task_id>")
def api_check(subj_id, task_id):
    check_csrf()
    task = catalog().task(subj_id, task_id)
    if task is None:
        return json_error("not found", 404)
    key = f"user:{g.user['id']}" if g.user else f"ip:{request.remote_addr}"
    if not check_limiter.allow(key, current_app.config["CHECKS_PER_MINUTE"]):
        return json_error(t("error.rate_limit"), 429)
    data = request.get_json(silent=True) or {}
    given_all = data.get("answers") if isinstance(data.get("answers"), dict) else {}
    results = {}
    for part in task.parts:
        if part["id"] in given_all:
            given = given_all[part["id"]]
            results[part["id"]] = (given, check_part(part, given))
    if g.user and results:
        progress.record(g.user["id"], task.key, results)
        g.pop("solved", None)
    done = solved().get(task.key, set()) | {pid for pid, (_, ok) in results.items() if ok}
    return {
        "results": {pid: ok for pid, (_, ok) in results.items()},
        "solved": len(done & {p["id"] for p in task.parts}),
        "total": len(task.parts),
        "saved": bool(g.user),
    }


@bp.post("/api/answers/<subj_id>/<task_id>")
def api_answers(subj_id, task_id):
    """Правильные ответы: одной части ({"part": id}) или всех. В прогресс не засчитываются."""
    check_csrf()
    task = catalog().task(subj_id, task_id)
    if task is None:
        return json_error("not found", 404)
    key = f"user:{g.user['id']}" if g.user else f"ip:{request.remote_addr}"
    if not check_limiter.allow(key, current_app.config["CHECKS_PER_MINUTE"]):
        return json_error(t("error.rate_limit"), 429)
    data = request.get_json(silent=True) or {}
    wanted = data.get("part")
    md_inline = current_app.jinja_env.filters["md_inline"]
    answers = {}
    for part in task.parts:
        if wanted is not None and part["id"] != wanted:
            continue
        values = expected_answers(part)
        answers[part["id"]] = {
            "values": values,
            "html": " / ".join(str(md_inline(v)) for v in values),
        }
    if wanted is not None and not answers:
        return json_error("not found", 404)
    return {"answers": answers}


@bp.post("/api/ai/<subj_id>/<unit_id>")
def api_ai(subj_id, unit_id):
    """Подсказка ИИ. JSON: {messages: [{role, content}], task: id|null, answers: {part: value}}."""
    check_csrf()
    cfg = current_app.config
    if not ai.enabled(cfg):
        return json_error(t("ai.unavailable"), 503)
    if cfg["AI_LOGIN_REQUIRED"] and not g.user:
        return json_error(t("ai.login_required"), 403)
    subj = catalog().subject(subj_id)
    unit = subj.unit(unit_id) if subj else None
    if unit is None:
        return json_error("not found", 404)
    data = request.get_json(silent=True) or {}
    history = ai.clean_history(data.get("messages"))
    if not history:
        return json_error(t("ai.empty"), 400)

    key = f"user:{g.user['id']}" if g.user else f"ip:{request.remote_addr}"
    if not ai_minute_limiter.allow(key, cfg["AI_PER_MINUTE"]):
        return json_error(t("ai.rate_minute"), 429)
    if not ai_day_limiter.allow(key, cfg["AI_PER_DAY"]):
        return json_error(t("ai.rate_day"), 429)

    lang = current_lang()
    task_id = data.get("task")
    if task_id:
        task = catalog().task(subj.id, str(task_id))
        if task is None or task.unit != unit.id:
            return json_error("not found", 404)
        answers = data.get("answers") if isinstance(data.get("answers"), dict) else {}
        context = ai.task_context(subj, unit, task, lang, answers)
    else:
        context = ai.lesson_context(catalog(), subj, unit, lang)

    try:
        reply = ai.ask(cfg, ai.system_prompt(context, lang), history)
    except ai.AIError as exc:
        current_app.logger.warning("AI request failed: %s", exc)
        return json_error(t("ai.error"), 502)
    return {"reply": reply}


@bp.route("/lang/<code>")
def set_lang(code):
    if code not in LANGS:
        abort(404)
    resp = make_response(redirect(safe_next(request.args.get("next"))))
    resp.set_cookie("lang", code, max_age=365 * 24 * 3600, samesite="Lax")
    return resp
