"""Команды: flask --app fiix fiix check | stamp | new-subject | new-unit | new-task | create-admin."""
import getpass
import re
import sys
from pathlib import Path

import click
from flask import current_app
from flask.cli import AppGroup
import yaml
from werkzeug.security import generate_password_hash

from .content import FRONT_MATTER, load_catalog, source_hash
from .db import connect
from .i18n import DEFAULT_LANG, bad_keys, missing_keys

fiix_cli = AppGroup("fiix", help="Nástroje FIIX.")


@fiix_cli.command("check")
def check():
    """Проверить контент и переводы UI. Код выхода 1 при ошибках."""
    cat = load_catalog(current_app.config["CONTENT_DIR"])
    for issue in cat.issues:
        click.echo(str(issue))
    for lang, keys in missing_keys().items():
        for key in keys:
            click.echo(f"[error] i18n/ui.{lang}.yaml: chýba kľúč '{key}'")
    for path, key in bad_keys():
        click.echo(f"[error] {path}: kľúč '{key}' nie je text (yes/no/on/off YAML číta ako áno/nie), dajte ho do úvodzoviek alebo premenujte")
    errors = len(cat.errors) + sum(map(len, missing_keys().values())) + len(bad_keys())
    warnings = len(cat.issues) - len(cat.errors)
    tasks = len(cat.tasks)
    units = sum(len(s.units) for s in cat.subjects)
    click.echo(f"predmety: {len(cat.subjects)}, oddiely: {units}, úlohy: {tasks}; "
               f"chyby: {errors}, upozornenia: {warnings}")
    sys.exit(1 if errors else 0)


@fiix_cli.command("stamp")
@click.argument("translation", type=click.Path(exists=True, dir_okay=False, path_type=Path))
def stamp(translation):
    """Отметить перевод как актуальный: записать хэш текущего sk-оригинала в translated_from.

    Запускать только после того, как перевод действительно сверен с оригиналом.
    """
    name = translation.name  # lesson.uk.md
    stem, lang, ext = name.rsplit(".", 2)
    if lang == DEFAULT_LANG or ext != "md":
        raise click.UsageError("očakáva sa preklad, napr. lesson.uk.md")
    original = translation.with_name(f"{stem}.{DEFAULT_LANG}.md")
    if not original.exists():
        raise click.UsageError(f"originál {original} neexistuje")
    raw = translation.read_text(encoding="utf-8")
    m = FRONT_MATTER.match(raw)
    body = raw[m.end():] if m else raw
    lines = [l for l in (m.group(1).splitlines() if m else []) if not l.startswith("translated_from:")]
    lines.insert(0, f"translated_from: {source_hash(original)}")
    translation.write_text("---\n" + "\n".join(lines) + "\n---\n" + body, encoding="utf-8")
    click.echo(f"{translation}: translated_from = {source_hash(original)}")


@fiix_cli.command("create-admin")
@click.argument("username")
def create_admin(username):
    """Создать администратора или выдать роль admin существующему пользователю."""
    conn = connect(current_app.config["DATABASE"])
    row = conn.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone()
    if row:
        conn.execute("UPDATE users SET role = 'admin' WHERE id = ?", (row["id"],))
        click.echo(f"{username}: rola admin")
    else:
        password = getpass.getpass("Heslo: ")
        if len(password) < 8 or password != getpass.getpass("Heslo znova: "):
            raise click.UsageError("heslo musí mať aspoň 8 znakov a zhodovať sa")
        conn.execute("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')",
                     (username, generate_password_hash(password)))
        click.echo(f"{username}: vytvorený admin")
    conn.commit()
    conn.close()


# --- заготовки контента ---

ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,48}$")

UNIT_YAML = """title:
  sk: TODO názov oddielu
  uk: TODO назва розділу
summary:
  sk: TODO jedna veta o oddiele
  uk: TODO одне речення про розділ
sources:
  - TODO zdroj (napr. Materiál 3, s. 12–20)
tasks: []
"""

TASK_YAML = """title:
  sk: TODO názov úlohy
  uk: TODO назва задачі
source: TODO zdroj (napr. Materiál 3, cvičenie 2)
level: A
parts:
  - id: a
    kind: text            # text | choice | multi
    prompt:
      sk: TODO zadanie časti
      uk: TODO умова частини
    answer: ["TODO"]
  - id: b
    kind: choice
    prompt: "TODO She ___ to school."
    options: [go, goes, going]
    answer: goes
"""

STUBS = {
    "lesson": ("# TODO\n\nTODO text lekcie.\n", "# TODO\n\nTODO текст уроку.\n"),
    "statement": ("TODO zadanie úlohy.\n", "TODO умова задачі.\n"),
    "solution": ("TODO riešenie.\n", "TODO розв'язок.\n"),
}


def _content_root():
    return Path(current_app.config["CONTENT_DIR"])


def _check_id(value, what):
    if not ID_RE.match(value) or value == "media":
        raise click.UsageError(f"{what} '{value}': len malé písmená, číslice a '-', nie 'media'")


def _append_to_list(yaml_path, key, value):
    """Добавить value в список key в YAML-файле; комментарии в начале файла сохраняются."""
    raw = yaml_path.read_text(encoding="utf-8")
    header = "".join(line + "\n" for line in raw.splitlines() if line.startswith("#"))
    data = yaml.safe_load(raw) or {}
    items = list(data.get(key) or [])
    if value not in items:
        items.append(value)
    data[key] = items
    yaml_path.write_text(header + yaml.safe_dump(data, allow_unicode=True, sort_keys=False, width=110),
                         encoding="utf-8")


def _write_stub(folder, stem):
    sk, uk = STUBS[stem]
    (folder / f"{stem}.sk.md").write_text(sk, encoding="utf-8")
    (folder / f"{stem}.uk.md").write_text(uk, encoding="utf-8")


@fiix_cli.command("new-subject")
@click.argument("subject")
@click.option("--icon", default=None, help="2–3 znaky na ikonu (napr. EN)")
def new_subject(subject, icon):
    """Создать предмет content/<subject>/subject.yaml."""
    _check_id(subject, "predmet")
    folder = _content_root() / subject
    if folder.exists():
        raise click.UsageError(f"{folder} už existuje")
    folder.mkdir(parents=True)
    (folder / "subject.yaml").write_text(
        f"title:\n  sk: TODO názov predmetu\n  uk: TODO назва предмета\n"
        f"icon: {icon or subject[:2].upper()}\norder: 100\nunits: []\n", encoding="utf-8")
    click.echo(f"vytvorené: {folder / 'subject.yaml'}")


@fiix_cli.command("new-unit")
@click.argument("subject")
@click.argument("unit")
def new_unit(subject, unit):
    """Создать раздел с заготовками и добавить его в конец units в subject.yaml."""
    _check_id(unit, "oddiel")
    subj_dir = _content_root() / subject
    if not (subj_dir / "subject.yaml").exists():
        raise click.UsageError(f"predmet '{subject}' neexistuje (content/{subject}/subject.yaml)")
    folder = subj_dir / unit
    if folder.exists():
        raise click.UsageError(f"{folder} už existuje")
    folder.mkdir()
    (folder / "unit.yaml").write_text(UNIT_YAML, encoding="utf-8")
    _write_stub(folder, "lesson")
    _append_to_list(subj_dir / "subject.yaml", "units", unit)
    click.echo(f"vytvorené: {folder}  (unit.yaml, lesson.sk.md, lesson.uk.md)")


@fiix_cli.command("new-task")
@click.argument("subject")
@click.argument("unit")
@click.argument("task")
@click.option("--embedded", is_flag=True, help="úloha len vnútri lekcie (::: task <id>), nie v zozname tasks")
def new_task(subject, unit, task, embedded):
    """Создать задачу с заготовками в <subject>/<unit>/tasks/<task>/."""
    _check_id(task, "úloha")
    root = _content_root()
    unit_dir = root / subject / unit
    if not (unit_dir / "unit.yaml").exists():
        raise click.UsageError(f"oddiel '{subject}/{unit}' neexistuje")
    if any(p.name == task for p in (root / subject).glob("*/tasks/*")):
        raise click.UsageError(f"úloha '{task}' už v predmete '{subject}' existuje")
    folder = unit_dir / "tasks" / task
    folder.mkdir(parents=True)
    (folder / "task.yaml").write_text(TASK_YAML, encoding="utf-8")
    _write_stub(folder, "statement")
    _write_stub(folder, "solution")
    if embedded:
        click.echo(f"vytvorené: {folder}\nvložte do lekcie riadok:  ::: task {task}")
    else:
        _append_to_list(unit_dir / "unit.yaml", "tasks", task)
        click.echo(f"vytvorené: {folder}  (pridané do tasks v unit.yaml)")
