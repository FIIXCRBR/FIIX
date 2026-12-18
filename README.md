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

### Задачи на C (онлайн-компилятор)

Часть `kind: code` в `task.yaml` — редактор кода на странице задачи. «Spustiť» запускает программу с
вводом ученика, «Skontrolovať» прогоняет тесты задачи. Тесты (вход и ожидаемый вывод) и образцовое решение
остаются на сервере; ученику показываются только вход/выход тестов с `sample: true` (они и так в условии).
Все тесты проверяются одним запросом к компилятору (`fiix/compiler.py` дописывает к коду обвязку с `fork()`),
если обвязка не работает — по одному запросу на тест. Без ключа кнопки показывают «запуск не включён».

```json
{
  "COMPILER_PROVIDER": "onlinecompiler",
  "COMPILER_API_KEY": "ключ onlinecompiler.io"
}
```

- `onlinecompiler` (по умолчанию): [onlinecompiler.io](https://onlinecompiler.io/docs), запрос
  `POST /api/run-code-sync/`, ключ уходит в заголовке `Authorization`. `COMPILER_URL` по умолчанию
  `https://api.onlinecompiler.io`, `COMPILER_LANGUAGE` — id компилятора (по умолчанию `gcc-15`).
- `judge0`: `COMPILER_URL` по умолчанию `https://judge0-ce.p.rapidapi.com`, ключ уходит в
  заголовке `X-RapidAPI-Key`; для своего сервера Judge0 укажите его адрес (ключ тогда идёт в `X-Auth-Token`).
  `COMPILER_LANGUAGE` — `language_id` (по умолчанию 50, C GCC).
- `jdoodle`: `COMPILER_API_KEY` = clientId, `COMPILER_API_SECRET` = clientSecret, `COMPILER_LANGUAGE` —
  versionIndex (по умолчанию 5).
- `local`: gcc на этом компьютере без песочницы, только для разработки (ключ не нужен).

Лимиты: `COMPILER_PER_MINUTE` (6), `COMPILER_PER_DAY` (100), `COMPILER_LOGIN_REQUIRED` (по умолчанию только
для вошедших). Домены `*.p.rapidapi.com` и `api.jdoodle.com` есть в списке разрешённых сайтов бесплатного
PythonAnywhere; `api.onlinecompiler.io` там, возможно, нет, тогда нужен платный аккаунт или запрос на
добавление домена. Тест `tests/test_compiler.py` прогоняет образцовые решения всех задач через локальный gcc.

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
