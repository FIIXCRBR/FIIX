# Как добавлять материалы в FIIX

Правила проекта (языки, источники, что нельзя упоминать) собраны в [CLAUDE.md](../CLAUDE.md). Прочитай их
перед началом.

## 1. Подготовка (один раз)

```powershell
git clone https://github.com/FIIXCRBR/FIIX.git
cd FIIX
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
```

Исходные материалы (PDF, сканы) клади в папку `sources/`. Она не попадает в git и не отдаётся сайтом.

Сайт локально (http://127.0.0.1:5000) перечитывает контент сам при каждом сохранении файла:

```powershell
.\.venv\Scripts\python -m flask --app fiix run --debug
```

## 2. Порядок работы над разделом

1. Создай заготовку раздела. Она добавится в конец списка разделов предмета:
   ```powershell
   .\.venv\Scripts\python -m flask --app fiix fiix new-unit english present-simple
   ```
2. Заполни `unit.yaml`: названия на sk и uk, `sources` (откуда материал, нейтрально: `Materiál 2, s. 4–9`).
3. Напиши урок `lesson.sk.md` по источнику своими словами. Примеры и задачи из материалов преподавателей
   не копируй, составляй свои похожие (см. [CLAUDE.md](../CLAUDE.md)).
4. Добавь задачи:
   ```powershell
   .\.venv\Scripts\python -m flask --app fiix fiix new-task english present-simple ps-forms
   .\.venv\Scripts\python -m flask --app fiix fiix new-task english present-simple ps-drill --embedded
   ```
   Первая появится в списке задач раздела. Вторая (`--embedded`) только внутри урока, в том месте, где
   стоит строка `::: task ps-drill`.
5. Переведи `lesson.uk.md`, `statement.uk.md`, `solution.uk.md` и uk-поля в YAML.
6. Отметь переводы сверенными (по одному файлу):
   ```powershell
   .\.venv\Scripts\python -m flask --app fiix fiix stamp content/english/present-simple/lesson.uk.md
   ```
7. Проверь:
   ```powershell
   .\.venv\Scripts\python -m flask --app fiix fiix check
   ```
   Должно быть `chyby: 0`. В заготовках стоят метки `TODO`: пока хоть одна осталась, проверка выдаёт ошибку.
8. Посмотри раздел на локальном сайте на обоих языках (переключатель SK/UK в шапке), затем сделай коммит.

Если потом меняешь словацкий текст, переведи изменение и снова выполни `stamp` для uk-файла. Иначе на сайте
появится плашка «перевод может быть неактуальным».

## 3. Структура файлов

```
content/english/
  subject.yaml                     название предмета, units: [порядок разделов]
  present-simple/                  раздел; имя папки = id в адресе /english/present-simple/
    unit.yaml                      title, summary, sources, tasks: [порядок задач]
    lesson.sk.md                   урок
    lesson.uk.md                   перевод (шапку translated_from пишет команда stamp)
    media/                         картинки и аудио урока
    tasks/
      ps-forms/                    задача; имя папки = id
        task.yaml                  title, source, level, части ответа
        statement.sk.md / .uk.md   условие
        solution.sk.md / .uk.md    разбор (необязателен; показывается по кнопке)
        media/                     картинки и аудио задачи
```

id (имена папок): только маленькие латинские буквы, цифры и `-`. После публикации id не меняй: к ним
привязан прогресс пользователей. Порядок задаётся списками `units` и `tasks`, а не именами.

## 4. Урок: Markdown и вставки

Обычный Markdown: заголовки `##`, списки, **жирный**, *курсив*, таблицы, `код`.

```
::: tip
Выделенная подсказка.
:::

::: note
Замечание (рамка пунктиром).
:::

::: solution
Раскрывающееся решение. Можно задать свой заголовок: ::: solution Postup
:::

::: quiz
She ___ coffee every morning.
- [ ] drink
- [x] drinks
- [ ] drinking
> Tretia osoba jednotného čísla: sloveso + -s.
:::

::: cards Slovíčka
lift | elevator
flat | apartment
:::

::: task ps-drill

::: audio dialog-1.mp3
```

- **quiz** проверяется прямо в браузере. Если отмечено несколько `[x]`, ученик выбирает несколько вариантов.
  Строки `>` — объяснение, оно появляется после правильного ответа.
- **cards** — карточки-тренажёр: строка `лицевая сторона | обратная сторона` (разделитель ` | ` с пробелами).
  Ученик переворачивает карточку, отмечает «Viem» / «Ešte raz», может перемешать и сменить направление.
  Работает в браузере, прогресс не сохраняется. Без JS показывается обычный список пар.
- **task** и **audio** занимают одну строку и закрывающего `:::` не требуют.
- Картинка: `![popis](media/tabulka.png)`. Файл лежит в `media/` той же папки, что и текст.
- Допустимые файлы: png, jpg, jpeg, gif, svg, webp, mp3, ogg, wav, m4a. Проверка находит ссылки на
  несуществующие файлы.

## 5. Задача: task.yaml

```yaml
title:
  sk: Tvary slovesa v Present Simple
  uk: Форми дієслова в Present Simple
source: Materiál 2, cvičenie 3
level: A                  # любая короткая метка сложности
parts:
  - id: a
    kind: text
    prompt: "He ___ (not / like) tea."     # одна строка для всех языков (английский текст)
    answer: ["doesn't like", "does not like"]
  - id: b
    kind: choice
    prompt:
      sk: Vyber správny tvar.
      uk: Обери правильну форму.
    options: [go, goes, going]
    answer: goes
  - id: c
    kind: multi
    prompt: "Which verbs take -es?"
    options: [watch, play, go, read]
    answer: [watch, go]
```

| kind | Ответ ученика | Как проверяется |
|---|---|---|
| `text` | ввод строки | регистр, лишние пробелы, вид апострофа (’ и ') и точка в конце не важны; `answer` — список всех допустимых вариантов; `case_sensitive: true` — с учётом регистра |
| `choice` | один вариант | `answer` должен быть одним из `options` |
| `multi` | несколько вариантов | совпадает весь набор отмеченных |

- `prompt` — строка (одна для обоих языков) или `{sk: ..., uk: ...}`.
- `example: ...` у части `text` показывается серым внутри поля ввода как подсказка формата.
- Прогресс считается по частям: задача показывается как «2/3».

## 6. Отдача изменений

```powershell
.\.venv\Scripts\python -m pytest -q
.\.venv\Scripts\python -m flask --app fiix fiix check
git add content
git commit -m "English: present simple"
git push
```

Если работаешь через ветку и pull request, GitHub сам запустит тесты и `fiix check` и покажет ошибки.
