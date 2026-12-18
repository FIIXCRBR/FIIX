"""Языки sk (исходный) и uk. UI-строки по ключам из i18n/ui.<lang>.yaml."""
from functools import lru_cache
from pathlib import Path

import yaml
from flask import g, request

LANGS = ("sk", "uk")
DEFAULT_LANG = "sk"
LANG_NAMES = {"sk": "Slovenčina", "uk": "Українська"}
_DIR = Path(__file__).parent / "i18n"


@lru_cache(maxsize=None)
def strings(lang):
    data = yaml.safe_load((_DIR / f"ui.{lang}.yaml").read_text(encoding="utf-8")) or {}
    return {str(k): str(v) for k, v in data.items()}


def current_lang():
    lang = getattr(g, "lang", None)
    if lang is None:
        lang = request.cookies.get("lang") if request else None
        if lang not in LANGS:
            lang = DEFAULT_LANG
        g.lang = lang
    return lang


def t(key, **kwargs):
    lang = current_lang()
    text = strings(lang).get(key) or strings(DEFAULT_LANG).get(key) or key
    return text.format(**kwargs) if kwargs else text


def loc(value, lang=None):
    """Значение из контента: строка (одна для всех языков) или {sk: ..., uk: ...}."""
    if not isinstance(value, dict):
        return value
    lang = lang or current_lang()
    return value.get(lang) or value.get(DEFAULT_LANG) or ""


JS_KEYS = ("quiz.correct", "quiz.wrong", "task.correct", "task.wrong", "task.empty", "task.all_done",
           "task.saved", "task.network_error", "ai.thinking", "ai.error", "ai.ask", "quiz.label", "task.kicker",
           "code.running", "code.output", "code.no_output", "code.compile_error", "code.runtime_error",
           "code.timeout", "code.wrong", "code.ok", "code.test", "code.hidden", "code.input", "code.expected",
           "code.got", "code.passed", "code.exit_code", "code.empty", "code.reset_confirm")


def js_strings():
    return {key: t(key) for key in JS_KEYS}


def _flatten(data, prefix=""):
    out = {}
    for k, v in (data or {}).items():
        key = f"{prefix}{k}"
        if isinstance(v, dict):
            out.update(_flatten(v, key + "."))
        else:
            out[key] = str(v)
    return out


@lru_cache(maxsize=None)
def trainer_texts(lang, group=None):
    """Тексты тренажёров из i18n/trainers/<группа>.<lang>.yaml как {"<группа>.<ключ>": текст}.
    group=None — все группы."""
    out = {}
    for path in sorted((_DIR / "trainers").glob(f"*.{lang}.yaml")):
        stem = path.name[: -len(f".{lang}.yaml")]
        if group is None or stem == group:
            out.update(_flatten(yaml.safe_load(path.read_text(encoding="utf-8")), stem + "."))
    return out


def trainer_strings(groups):
    """Тексты названных групп на текущем языке (с откатом на sk) — для <script id="trainer-i18n">."""
    lang = current_lang()
    out = {}
    for group in groups:
        own = trainer_texts(lang, group)
        out.update({k: own.get(k) or v for k, v in trainer_texts(DEFAULT_LANG, group).items()})
    return out


def bad_keys():
    """Ключи YAML, которые не строки (yes/no/on/off/true YAML читает как bool): [(файл, ключ)]."""
    out = []

    def walk(data, path, prefix=""):
        for k, v in (data or {}).items():
            if not isinstance(k, str):
                out.append((path, f"{prefix}{k}"))
            if isinstance(v, dict):
                walk(v, path, f"{prefix}{k}.")

    for path in sorted(_DIR.glob("*.yaml")) + sorted((_DIR / "trainers").glob("*.yaml")):
        walk(yaml.safe_load(path.read_text(encoding="utf-8")), path.relative_to(_DIR.parent).as_posix())
    return out


def missing_keys():
    """Ключи, которые есть в sk, но не переведены в остальных языках (UI и тренажёры)."""
    out = {}
    for lang in LANGS:
        if lang == DEFAULT_LANG:
            continue
        ui = sorted(set(strings(DEFAULT_LANG)) - set(strings(lang)))
        tr = sorted(set(trainer_texts(DEFAULT_LANG)) ^ set(trainer_texts(lang)))
        out[lang] = ui + [f"trainers:{k}" for k in tr]
    return out
