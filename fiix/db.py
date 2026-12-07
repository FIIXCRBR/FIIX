"""SQLite: пользователи, сброс паролей, прогресс по частям задач.

Схема задаётся нумерованными файлами migrations/NNN_*.sql; применённая версия хранится в PRAGMA user_version.
"""
import sqlite3
from pathlib import Path

from flask import current_app, g

MIGRATIONS = Path(__file__).parent / "migrations"


def get_db():
    if "db" not in g:
        g.db = connect(current_app.config["DATABASE"])
    return g.db


def connect(path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def close_db(_exc=None):
    conn = g.pop("db", None)
    if conn is not None:
        conn.close()


def migrate(path):
    conn = connect(path)
    try:
        current = conn.execute("PRAGMA user_version").fetchone()[0]
        for file in sorted(MIGRATIONS.glob("*.sql")):
            version = int(file.name.split("_", 1)[0])
            if version > current:
                conn.executescript(file.read_text(encoding="utf-8"))
                conn.execute(f"PRAGMA user_version = {version}")
                conn.commit()
    finally:
        conn.close()


def init_app(app):
    app.teardown_appcontext(close_db)
    migrate(app.config["DATABASE"])
