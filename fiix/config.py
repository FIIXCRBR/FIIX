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
}


def _coerce(default, raw):
    if isinstance(default, bool):
        return raw.strip().lower() in ("1", "true", "yes", "on")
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
