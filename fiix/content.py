"""Загрузка и проверка контента из content/.

content/<subj>/subject.yaml                  title {sk,uk}, summary, icon, order, units: [порядок]
content/<subj>/<unit>/unit.yaml              title, summary, sources: [...], tasks: [порядок на странице]
content/<subj>/<unit>/lesson.sk.md           урок; lesson.uk.md с шапкой translated_from: <хэш sk>
content/<subj>/<unit>/tasks/<task>/task.yaml title, type, level, points, source, parts: [...]
                                     statement.<lang>.md, solution.<lang>.md

id предмета, раздела и задачи — это имя папки; порядок задаётся списками, а не именами.
"""
import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path

import yaml

from . import answers
from .i18n import DEFAULT_LANG, LANGS
from .lesson import MEDIA_EXT, LessonError, Renderer, media_refs, stray_asterisks

TASK_REF = re.compile(r"^:::\s*task\s+(\S+)\s*$", re.M)
FRONT_MATTER = re.compile(r"\A---\r?\n(.*?)\r?\n---\r?\n?", re.S)


@dataclass
class Issue:
    level: str  # "error" | "warning"
    where: str
    message: str

    def __str__(self):
        return f"[{self.level}] {self.where}: {self.message}"


@dataclass
class Text:
    body: str
    lang: str          # язык, на котором реально показан текст
    missing: bool      # перевода нет, показан исходник
    stale: bool        # перевод сделан с устаревшей версии sk


def source_hash(path):
    data = path.read_bytes().replace(b"\r\n", b"\n")
    return hashlib.sha256(data).hexdigest()[:12]


def split_front_matter(raw):
    m = FRONT_MATTER.match(raw)
    if not m:
        return {}, raw
    return yaml.safe_load(m.group(1)) or {}, raw[m.end():]


def read_localized(folder, stem, lang):
    """Текст <stem>.<lang>.md; без перевода — исходник sk с флагом missing."""
    sk = folder / f"{stem}.{DEFAULT_LANG}.md"
    if not sk.exists():
        return None
    if lang != DEFAULT_LANG:
        tr = folder / f"{stem}.{lang}.md"
        if tr.exists():
            meta, body = split_front_matter(tr.read_text(encoding="utf-8"))
            stale = str(meta.get("translated_from", "")) != source_hash(sk)
            return Text(body, lang, missing=False, stale=stale)
    _meta, body = split_front_matter(sk.read_text(encoding="utf-8"))
    return Text(body, DEFAULT_LANG, missing=lang != DEFAULT_LANG, stale=False)


@dataclass
class Task:
    id: str
    subject: str
    unit: str
    dir: Path
    title: object
    type: str
    level: str
    points: int
    source: str
    parts: list

    @property
    def key(self):
        return f"{self.subject}/{self.id}"

    def statement(self, lang):
        return read_localized(self.dir, "statement", lang)

    def solution(self, lang):
        return read_localized(self.dir, "solution", lang)


@dataclass
class Unit:
    id: str
    subject: str
    dir: Path
    title: object
    summary: object
    sources: list
    tasks: list = field(default_factory=list)          # показываются списком на странице раздела
    embedded: list = field(default_factory=list)       # только внутри урока

    def lesson(self, lang):
        return read_localized(self.dir, "lesson", lang)


@dataclass
class Subject:
    id: str
    dir: Path
    title: object
    summary: object
    icon: str
    order: int
    math: bool
    units: list = field(default_factory=list)

    def unit(self, unit_id):
        return next((u for u in self.units if u.id == unit_id), None)


@dataclass
class Catalog:
    subjects: list = field(default_factory=list)
    tasks: dict = field(default_factory=dict)          # (subject, task_id) -> Task
    issues: list = field(default_factory=list)

    def subject(self, subject_id):
        return next((s for s in self.subjects if s.id == subject_id), None)

    def task(self, subject_id, task_id):
        return self.tasks.get((subject_id, task_id))

    @property
    def errors(self):
        return [i for i in self.issues if i.level == "error"]


class _Loader:
    def __init__(self, root):
        self.root = Path(root)
        self.cat = Catalog()

    def issue(self, level, path, message):
        try:
            where = path.relative_to(self.root).as_posix()
        except ValueError:
            where = str(path)
        self.cat.issues.append(Issue(level, where, message))

    def todo(self, path, text):
        if "TODO" in text:
            self.issue("error", path, "obsahuje TODO: šablóna ešte nie je vyplnená")

    def yaml(self, path):
        try:
            raw = path.read_text(encoding="utf-8")
            self.todo(path, raw)
            data = yaml.safe_load(raw) or {}
        except yaml.YAMLError as exc:
            self.issue("error", path, f"chybný YAML: {exc}")
            return None
        if not isinstance(data, dict):
            self.issue("error", path, "očakáva sa slovník")
            return None
        return data

    def localized(self, path, data, key, required=True):
        value = data.get(key)
        if value is None:
            if required:
                self.issue("error", path, f"chýba pole '{key}'")
            return ""
        if isinstance(value, dict):
            for lang in LANGS:
                if not value.get(lang):
                    self.issue("error", path, f"pole '{key}' nemá jazyk '{lang}'")
        return value

    @staticmethod
    def part_texts(raw):
        """Texty časti, ktoré sa renderujú (zadanie, možnosti, ich preklady)."""
        prompt = raw.get("prompt")
        texts = list(prompt.values()) if isinstance(prompt, dict) else [prompt]
        texts += list(raw.get("options") or [])
        labels = raw.get("option_labels")
        if isinstance(labels, dict):
            for items in labels.values():
                texts += list(items) if isinstance(items, list) else []
        return [str(t) for t in texts if t is not None]

    def text_files(self, folder, stem, required=True):
        sk = folder / f"{stem}.{DEFAULT_LANG}.md"
        if not sk.exists():
            if required:
                self.issue("error", sk, "súbor chýba")
            return
        for lang in LANGS:
            f = folder / f"{stem}.{lang}.md"
            if f.exists():
                body = split_front_matter(f.read_text(encoding="utf-8"))[1]
                self.todo(f, body)
                try:
                    rendered = Renderer(lambda key: key).render(body)
                except LessonError as exc:
                    self.issue("error", f, str(exc))
                else:
                    for line in stray_asterisks(rendered)[:3]:
                        self.issue("warning", f, f"v texte zostali hviezdičky, zvýraznenie sa nepodarilo: {line[:80]}")
                for name in sorted(media_refs(body)):
                    target = folder / "media" / name
                    if Path(name).suffix.lower() not in MEDIA_EXT:
                        self.issue("error", f, f"media/{name}: nepodporovaný typ súboru")
                    elif ".." in Path(name).parts or not target.is_file():
                        self.issue("error", f, f"media/{name}: súbor neexistuje v {folder.name}/media/")
        for lang in LANGS:
            if lang == DEFAULT_LANG:
                continue
            tr = folder / f"{stem}.{lang}.md"
            if not tr.exists():
                self.issue("error", tr, "chýba preklad")
                continue
            meta, _ = split_front_matter(tr.read_text(encoding="utf-8"))
            if str(meta.get("translated_from", "")) != source_hash(sk):
                self.issue("warning", tr, f"preklad je zastaraný (aktuálny hash {source_hash(sk)})")

    # --- уровни ---

    def load(self):
        if not self.root.is_dir():
            self.issue("error", self.root, "priečinok s obsahom neexistuje")
            return self.cat
        for d in sorted(p for p in self.root.iterdir() if p.is_dir()):
            if (d / "subject.yaml").exists():
                subj = self.subject(d)
                if subj:
                    self.cat.subjects.append(subj)
        self.cat.subjects.sort(key=lambda s: (s.order, s.id))
        return self.cat

    def subject(self, d):
        path = d / "subject.yaml"
        data = self.yaml(path)
        if data is None:
            return None
        subj = Subject(
            id=d.name, dir=d,
            title=self.localized(path, data, "title"),
            summary=self.localized(path, data, "summary", required=False),
            icon=str(data.get("icon", d.name[:2].upper())),
            order=int(data.get("order", 100)),
            math=bool(data.get("math", False)),
        )
        listed = [str(u) for u in data.get("units") or []]
        for unit_id in listed:
            ud = d / unit_id
            if not (ud / "unit.yaml").exists():
                self.issue("error", path, f"oddiel '{unit_id}' nemá {unit_id}/unit.yaml")
                continue
            unit = self.unit(subj, ud)
            if unit:
                subj.units.append(unit)
        for ud in d.iterdir():
            if (ud / "unit.yaml").exists() and ud.name not in listed:
                self.issue("warning", ud, "oddiel nie je v zozname units v subject.yaml, na webe sa nezobrazí")
        return subj

    def unit(self, subj, d):
        path = d / "unit.yaml"
        data = self.yaml(path)
        if data is None:
            return None
        sources = [str(s) for s in data.get("sources") or []]
        if not sources:
            self.issue("error", path, "chýba 'sources': každý oddiel musí uvádzať zdroje")
        unit = Unit(
            id=d.name, subject=subj.id, dir=d,
            title=self.localized(path, data, "title"),
            summary=self.localized(path, data, "summary", required=False),
            sources=sources,
        )
        self.text_files(d, "lesson")

        found = {}
        tasks_dir = d / "tasks"
        if tasks_dir.is_dir():
            for td in sorted(p for p in tasks_dir.iterdir() if p.is_dir()):
                task = self.task(subj, unit, td)
                if task is None:
                    continue
                if (subj.id, task.id) in self.cat.tasks:
                    self.issue("error", td, f"úloha '{task.id}' už v predmete existuje")
                    continue
                self.cat.tasks[(subj.id, task.id)] = task
                found[task.id] = task

        refs = set()
        for lang in LANGS:
            f = d / f"lesson.{lang}.md"
            if f.exists():
                for ref in TASK_REF.findall(f.read_text(encoding="utf-8")):
                    refs.add(ref)
                    if ref not in found:
                        self.issue("error", f, f"'::: task {ref}' odkazuje na neexistujúcu úlohu tohto oddielu")

        listed = [str(t) for t in data.get("tasks") or []]
        for task_id in listed:
            if task_id in found:
                unit.tasks.append(found[task_id])
            else:
                self.issue("error", path, f"úloha '{task_id}' zo zoznamu tasks neexistuje")
        for task_id, task in found.items():
            if task_id in listed:
                continue
            if task_id in refs:
                unit.embedded.append(task)
            else:
                self.issue("warning", task.dir, "úloha nie je v zozname tasks ani v lekcii, na webe sa nezobrazí")
        return unit

    def task(self, subj, unit, d):
        path = d / "task.yaml"
        if not path.exists():
            self.issue("error", d, "chýba task.yaml")
            return None
        data = self.yaml(path)
        if data is None:
            return None
        if d.name == "media":
            self.issue("error", d, "názov 'media' je vyhradený pre súbory, premenujte úlohu")
            return None
        ttype = str(data.get("type", "answer"))
        if ttype != "answer":
            self.issue("error", path, f"typ úlohy '{ttype}' zatiaľ nie je podporovaný")
            return None
        if not data.get("source"):
            self.issue("error", path, "chýba 'source': odkiaľ úloha pochádza")
        parts, seen = [], set()
        for i, raw in enumerate(data.get("parts") or []):
            if not isinstance(raw, dict) or not raw.get("id"):
                self.issue("error", path, f"časť #{i + 1} nemá 'id'")
                continue
            pid = str(raw["id"])
            if pid in seen:
                self.issue("error", path, f"časť '{pid}' je duplicitná")
                continue
            seen.add(pid)
            if isinstance(raw.get("prompt"), dict):
                self.localized(path, raw, "prompt")
            for msg in answers.validate_part(raw):
                self.issue("error", path, f"časť '{pid}': {msg}")
            for text in self.part_texts(raw):
                try:
                    Renderer(lambda key: key).render_inline(text)
                except LessonError as exc:
                    self.issue("error", path, f"časť '{pid}': {exc}")
            parts.append(dict(raw, id=pid))
        if not parts:
            self.issue("error", path, "úloha nemá žiadne časti (parts)")
        self.text_files(d, "statement")
        self.text_files(d, "solution", required=False)
        return Task(
            id=d.name, subject=subj.id, unit=unit.id, dir=d,
            title=self.localized(path, data, "title"),
            type=ttype,
            level=str(data.get("level", "")),
            points=int(data.get("points", len(parts))),
            source=str(data.get("source", "")),
            parts=parts,
        )


def load_catalog(root):
    return _Loader(root).load()


def content_signature(root):
    """Меняется при любой правке файлов контента: по нему кэш перечитывается."""
    root = Path(root)
    if not root.is_dir():
        return None
    count, latest = 0, 0.0
    for p in root.rglob("*"):
        count += 1
        latest = max(latest, p.stat().st_mtime)
    return count, latest
