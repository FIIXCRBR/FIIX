"""Проверка ответов на части задач (на сервере: правильные ответы в браузер не уходят).

Типы частей (kind):
  text    свободный ввод; answer — строка или список допустимых вариантов;
          сравнение без учёта регистра, лишних пробелов, вида апострофа и точки в конце
          (case_sensitive: true — с учётом регистра)
  choice  один вариант из options; answer — значение варианта
  multi   несколько вариантов из options; answer — список значений
  code    программа на C; tests — [{input, output}] (sample: true — тест из условия, его вывод можно
          показать), answer — образцовое решение, starter — заготовка в редакторе. Проверка запуском
          через compiler.py (views.api_check), не здесь.
"""
import re
import unicodedata

KINDS = ("text", "choice", "multi", "code")

_APOSTROPHES = str.maketrans({"’": "'", "‘": "'", "ʼ": "'", "`": "'", "´": "'"})
_SPACES = re.compile(r"\s+")


def normalize_text(value, case_sensitive=False):
    s = unicodedata.normalize("NFC", str(value)).translate(_APOSTROPHES)
    s = _SPACES.sub(" ", s).strip()
    s = s.rstrip(".").rstrip()
    return s if case_sensitive else s.casefold()


def _as_list(value):
    if value is None:
        return []
    return [str(v) for v in value] if isinstance(value, list) else [str(value)]


def validate_part(part):
    """Ошибки описания части в task.yaml (для `flask fiix check`)."""
    kind = part.get("kind")
    if kind not in KINDS:
        return [f"neznámy kind '{kind}' (povolené: {', '.join(KINDS)})"]
    expected = _as_list(part.get("answer"))
    if not expected:
        return ["chýba 'answer'"]
    if kind == "text":
        return []
    if kind == "code":
        tests = part.get("tests")
        if not isinstance(tests, list) or not tests:
            return ["code: chýba zoznam 'tests'"]
        return [f"test #{i + 1}: potrebné sú 'input' a 'output' (reťazce)" for i, t in enumerate(tests)
                if not isinstance(t, dict) or not isinstance(t.get("input"), str)
                or not isinstance(t.get("output"), str)]
    options = _as_list(part.get("options"))
    if len(options) < 2:
        return ["'options' musí mať aspoň 2 možnosti"]
    errors = [f"odpoveď '{a}' nie je medzi options" for a in expected if a not in options]
    if kind == "choice" and len(expected) != 1:
        errors.append("choice má mať práve jednu správnu odpoveď")
    labels = part.get("option_labels")
    if labels is not None:
        if not isinstance(labels, dict):
            errors.append("'option_labels' má byť {jazyk: [popisy]}")
        else:
            errors += [f"option_labels.{lang} má mať {len(options)} položiek" for lang, items in labels.items()
                       if not isinstance(items, list) or len(items) != len(options)]
    return errors


def option_label(part, value, lang):
    """Popis možnosti v jazyku lang (option_labels), inak samotná hodnota."""
    labels = (part.get("option_labels") or {}).get(lang)
    options = _as_list(part.get("options"))
    if labels and value in options:
        return str(labels[options.index(value)])
    return value


def check_part(part, given):
    """given: строка (text, choice) или список строк (multi). Возвращает True/False."""
    kind = part["kind"]
    expected = _as_list(part.get("answer"))
    if kind == "text":
        cs = bool(part.get("case_sensitive"))
        value = normalize_text(given if isinstance(given, str) else "", cs)
        return value != "" and value in {normalize_text(a, cs) for a in expected}
    if kind == "choice":
        return isinstance(given, str) and given in expected
    if kind == "multi":
        return isinstance(given, list) and set(map(str, given)) == set(expected)
    return False


def expected_answers(part):
    """Правильные ответы части для кнопки «показать ответ» (список строк)."""
    return _as_list(part.get("answer"))


def answer_to_text(given):
    """Как сохранить ответ в истории попыток."""
    return " | ".join(map(str, given)) if isinstance(given, list) else str(given)
