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

### ИИ-помощник

Плавающая кнопка чата на страницах раздела и задачи: ученик просит подсказку, модель получает текст урока
или условие задачи (с вариантами, текущими ответами ученика и разбором), но не правильные ответы из
`task.yaml`. Запросы идут через сервер (`/api/ai/...`), ключ в браузер не попадает. Кнопка появляется,
только когда задан ключ. У каждой задачи и квиза есть кнопка «Opýtať sa AI»; она (или начатый ответ в
упражнении) выбирает, о каком упражнении вопрос, и модель получает в первую очередь его текст, варианты и
ответы ученика. Ответы модели показываются с оформлением Markdown (сервер рендерит его без сырого HTML).
Окно чата перетаскивается за шапку, позиция запоминается; двойной клик по шапке возвращает его на место.
Пример `config.local.json`:

```json
{
  "SECRET_KEY": "...",
  "AI_API_KEY": "nvapi-...",
  "AI_MODEL": "nvidia/nemotron-3-ultra-550b-a55b"
}
```

Остальные настройки (`fiix/config.py`): `AI_BASE_URL` (по умолчанию `https://integrate.api.nvidia.com/v1`,
подходит любой OpenAI-совместимый API), `AI_PER_MINUTE` / `AI_PER_DAY` (лимит вопросов на пользователя),
`AI_LOGIN_REQUIRED` (по умолчанию только для вошедших), `AI_MAX_TOKENS`, `AI_TIMEOUT`,
`AI_EXTRA_BODY` (поля, добавляемые в запрос; по умолчанию у Nemotron включён режим рассуждений,
`{"chat_template_kwargs": {"enable_thinking": true}}`, ученик видит только итоговый ответ; для другой
модели может понадобиться `{}`).
Домен `integrate.api.nvidia.com` есть в списке разрешённых сайтов бесплатного PythonAnywhere.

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
