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
           "task.saved", "task.network_error", "ai.thinking", "ai.error", "ai.ask", "quiz.label", "task.kicker")


def js_strings():
    return {key: t(key) for key in JS_KEYS}


def missing_keys():
    """Ключи, которые есть в sk, но не переведены в остальных языках."""
    base = set(strings(DEFAULT_LANG))
    return {lang: sorted(base - set(strings(lang))) for lang in LANGS if lang != DEFAULT_LANG}
