# FIIX

Сайт подготовки к písomkam и skúškam. Языки: **sk** (исходный) и **uk**.
Flask + Jinja + ванильный JS/CSS, SQLite, контент в файлах `content/`.

- Правила проекта: [CLAUDE.md](CLAUDE.md)
- Как добавлять материалы: [docs/AUTHORING.md](docs/AUTHORING.md)

## Запуск

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m flask --app fiix run --debug
```

Конфиг: env `FIIX_*` > `config.local.json` > значения по умолчанию (`fiix/config.py`).
В продакшене обязательно задать `FIIX_SECRET_KEY`. Хостинг: PythonAnywhere, `wsgi.py`.

## Команды (`flask --app fiix fiix ...`)

| Команда | Что делает |
|---|---|
| `check` | проверка контента и UI-переводов; код выхода 1 при ошибках |
| `new-subject <subj>` / `new-unit <subj> <unit>` / `new-task <subj> <unit> <task> [--embedded]` | заготовки контента |
| `stamp <файл.uk.md>` | отметить перевод сверенным с текущим sk-оригиналом |
| `create-admin <имя>` | создать админа или выдать роль admin |

Тесты: `python -m pytest`.

## Устройство

```
fiix/__init__.py   create_app, темы          fiix/content.py   загрузка и проверка контента
fiix/views.py      страницы, media, API       fiix/lesson.py    Markdown + вставки :::
fiix/answers.py    проверка ответов           fiix/progress.py  прогресс по частям задач
fiix/auth.py       вход, роли, CSRF, сброс    fiix/admin.py     /admin
fiix/cli.py        команды                    fiix/i18n.py      языки, UI-строки (i18n/ui.*.yaml)
fiix/db.py         SQLite + migrations/*.sql
```

Темы: `auto`, `paper`, `ink`, `chalk`, `sepia`, `contrast` (переменные в начале `fiix/static/css/fiix.css`).
