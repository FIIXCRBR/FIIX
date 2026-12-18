"""Конфиг: env FIIX_* > config.local.json > значения по умолчанию."""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

DEFAULTS = {
    "SECRET_KEY": "dev-only-change-me",
    "DATABASE": str(ROOT / "instance" / "fiix.sqlite"),
    "CONTENT_DIR": str(ROOT / "content"),
    "ALLOW_REGISTRATION": True,
    "RESET_LINK_HOURS": 48,
    "CHECKS_PER_MINUTE": 30,
    # ИИ-помощник (OpenAI-совместимый API). Без AI_API_KEY кнопка чата не показывается.
    "AI_API_KEY": "",
    "AI_BASE_URL": "https://integrate.api.nvidia.com/v1",
    "AI_MODEL": "nvidia/nemotron-3-ultra-550b-a55b",
    # дополнительные поля запроса; у Nemotron включён режим рассуждений (ученику показывается только ответ)
    "AI_EXTRA_BODY": {"chat_template_kwargs": {"enable_thinking": True}},
    # рассуждения тоже расходуют max_tokens, поэтому запас большой
    "AI_MAX_TOKENS": 4000,
    "AI_TIMEOUT": 120,
    "AI_PER_MINUTE": 5,
    "AI_PER_DAY": 60,
    "AI_LOGIN_REQUIRED": True,
    # Online-kompilátor pre úlohy v C (fiix/compiler.py). Bez COMPILER_API_KEY sa kód nespúšťa
    # (okrem COMPILER_PROVIDER "local" = gcc na serveri bez izolácie, len na vývoj).
    "COMPILER_PROVIDER": "onlinecompiler",  # onlinecompiler | judge0 | jdoodle | local
    "COMPILER_API_KEY": "",
    "COMPILER_API_SECRET": "",              # JDoodle: clientSecret (COMPILER_API_KEY = clientId)
    "COMPILER_URL": "",                     # prázdne = predvolená adresa poskytovateľa
    "COMPILER_LANGUAGE": "",                # onlinecompiler: id kompilátora (gcc-15); Judge0: language_id (50); JDoodle: versionIndex
    "COMPILER_TIMEOUT": 30,
    "COMPILER_PER_MINUTE": 6,
    "COMPILER_PER_DAY": 100,
    "COMPILER_LOGIN_REQUIRED": True,
}


def _coerce(default, raw):
    if isinstance(default, bool):
        return raw.strip().lower() in ("1", "true", "yes", "on")
    if isinstance(default, dict):
        return json.loads(raw)
    if isinstance(default, int):
        return int(raw)
    return raw


def load_config(overrides=None):
    cfg = dict(DEFAULTS)
    local = ROOT / "config.local.json"
    if local.exists():
        cfg.update(json.loads(local.read_text(encoding="utf-8")))
    for key, default in DEFAULTS.items():
        raw = os.environ.get(f"FIIX_{key}")
        if raw is not None:
            cfg[key] = _coerce(default, raw)
    if overrides:
        cfg.update(overrides)
    return cfg
