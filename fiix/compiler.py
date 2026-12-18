"""Запуск задач на C через онлайн-компилятор (onlinecompiler.io, Judge0 или JDoodle), локально через gcc для разработки.

Ключ API читается из конфига (config.local.json: "COMPILER_API_KEY") и в браузер не попадает. Тесты задачи
(вход и ожидаемый вывод) остаются на сервере: в компилятор уходят только входы, вывод сравнивается здесь.

Проверка всех тестов идёт одним запросом: к коду ученика дописывается main-обвязка, которая для каждого
теста делает fork(), подаёт вход через pipe и печатает метки вокруг вывода. Если обвязка в окружении
компилятора не работает, тесты запускаются по одному.

Провайдеры (COMPILER_PROVIDER):
  onlinecompiler  COMPILER_URL (по умолчанию https://api.onlinecompiler.io), COMPILER_API_KEY;
                  COMPILER_LANGUAGE — id компилятора (по умолчанию gcc-15)
  judge0   COMPILER_URL (по умолчанию RapidAPI judge0-ce), COMPILER_API_KEY; COMPILER_LANGUAGE — language_id
  jdoodle  COMPILER_API_KEY = clientId, COMPILER_API_SECRET = clientSecret; COMPILER_LANGUAGE — versionIndex
  local    gcc на этом компьютере, без песочницы: только для разработки и тестов
"""
import base64
import json
import os
import re
import secrets
import shutil
import subprocess
import tempfile
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from urllib.parse import urlparse

MAX_SOURCE_CHARS = 20000
MAX_STDIN_CHARS = 10000
MAX_OUTPUT_CHARS = 10000
TEST_SECONDS = 2           # лимит на один тест внутри обвязки
JUDGE0_STATUS = {5: "timeout", 6: "compile_error"}


class CompilerError(Exception):
    """Сервис компилятора недоступен или ответил ошибкой (не ошибка в коде ученика)."""


@dataclass
class Run:
    status: str                  # ok | compile_error | runtime_error | timeout
    stdout: str = ""
    stderr: str = ""
    compile_output: str = ""
    exit_code: int = 0


@dataclass
class TestResult:
    ok: bool
    status: str                  # ok | wrong | runtime_error | timeout
    stdout: str = ""


@dataclass
class Check:
    status: str                  # ok | compile_error
    compile_output: str = ""
    tests: list = field(default_factory=list)

    @property
    def passed(self):
        return self.status == "ok" and bool(self.tests) and all(t.ok for t in self.tests)


def provider(config):
    name = str(config.get("COMPILER_PROVIDER") or "").strip().lower()
    if name == "local":
        return name
    if not config.get("COMPILER_API_KEY"):
        return ""
    return name or "onlinecompiler"


def enabled(config):
    return provider(config) != ""


def _cut(text, limit=MAX_OUTPUT_CHARS):
    text = str(text or "")
    return text if len(text) <= limit else text[:limit] + "\n[…]"


def normalize_output(text):
    """Сравнение вывода: без \\r, пробелов в конце строк и пустых строк в конце."""
    lines = str(text or "").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    lines = [line.rstrip() for line in lines]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


# --- провайдеры: один запуск программы ---

def _post(url, payload, headers, timeout):
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), method="POST",
                                 headers={"Content-Type": "application/json", "Accept": "application/json",
                                          **headers})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise CompilerError(f"HTTP {exc.code}: {exc.read()[:300]!r}") from exc
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
        raise CompilerError(repr(exc)) from exc


def _b64(text):
    return base64.b64encode(text.encode("utf-8")).decode("ascii")


def _unb64(value):
    if not value:
        return ""
    try:
        return base64.b64decode(value).decode("utf-8", errors="replace")
    except ValueError:
        return str(value)


def _run_judge0(config, source, stdin):
    base = str(config.get("COMPILER_URL") or "https://judge0-ce.p.rapidapi.com").rstrip("/")
    headers = {}
    key = config.get("COMPILER_API_KEY")
    host = urlparse(base).hostname or ""
    if host.endswith("rapidapi.com"):
        headers = {"X-RapidAPI-Key": key, "X-RapidAPI-Host": host}
    elif key:
        headers = {"X-Auth-Token": key}
    payload = {
        "language_id": int(config.get("COMPILER_LANGUAGE") or 50),
        "source_code": _b64(source),
        "stdin": _b64(stdin),
        "cpu_time_limit": 10,
        "wall_time_limit": 15,
    }
    data = _post(f"{base}/submissions?base64_encoded=true&wait=true", payload, headers,
                 int(config.get("COMPILER_TIMEOUT") or 30))
    status_id = (data.get("status") or {}).get("id")
    if status_id in (None, 1, 2, 13, 14):
        raise CompilerError(f"judge0 status {data.get('status')!r}: {_unb64(data.get('message'))[:200]}")
    status = JUDGE0_STATUS.get(status_id, "ok" if status_id == 3 else "runtime_error")
    return Run(status, _cut(_unb64(data.get("stdout"))), _cut(_unb64(data.get("stderr"))),
               _cut(_unb64(data.get("compile_output"))), int(data.get("exit_code") or 0))


_GCC_ERROR = re.compile(r"(^|\n)[^\n]*:\d+:\d+: (fatal )?error:")


def _run_jdoodle(config, source, stdin):
    payload = {
        "clientId": config.get("COMPILER_API_KEY"),
        "clientSecret": config.get("COMPILER_API_SECRET"),
        "script": source,
        "stdin": stdin,
        "language": "c",
        "versionIndex": str(config.get("COMPILER_LANGUAGE") or "5"),
        "compileOnly": False,
    }
    url = str(config.get("COMPILER_URL") or "https://api.jdoodle.com/v1/execute")
    data = _post(url, payload, {}, int(config.get("COMPILER_TIMEOUT") or 30))
    if data.get("error") or data.get("statusCode") not in (200, None):
        raise CompilerError(f"jdoodle: {data.get('statusCode')} {str(data.get('error'))[:200]}")
    output = str(data.get("output") or "")
    # JDoodle vracia preklad aj beh v jednom poli output
    if _GCC_ERROR.search(output) and data.get("cpuTime") in (None, "", "0", 0):
        return Run("compile_error", compile_output=_cut(output))
    if "Timeout" in output and "JDoodle" in output:
        return Run("timeout", stdout=_cut(output))
    return Run("ok", stdout=_cut(output))


def _run_onlinecompiler(config, source, stdin):
    base = str(config.get("COMPILER_URL") or "https://api.onlinecompiler.io").rstrip("/")
    payload = {
        "compiler": str(config.get("COMPILER_LANGUAGE") or "gcc-15"),
        "code": source,
        "input": stdin,
        "time_limit": 10,
    }
    data = _post(f"{base}/api/run-code-sync/", payload, {"Authorization": str(config.get("COMPILER_API_KEY"))},
                 int(config.get("COMPILER_TIMEOUT") or 30))
    if not isinstance(data, dict) or "exit_code" not in data:
        raise CompilerError(f"onlinecompiler: {str(data)[:200]}")
    stdout = str(data.get("output") or "")
    # súbor sa u nich volá code.c, ostatní poskytovatelia ukazujú main.c
    stderr = re.sub(r"(?m)^code\.c:", "main.c:", str(data.get("error") or ""))
    try:
        exit_code = int(data.get("exit_code") or 0)
    except (TypeError, ValueError):
        exit_code = -1
    if exit_code == 0:
        return Run("ok", _cut(stdout), _cut(stderr))
    if exit_code == 124:
        return Run("timeout", _cut(stdout), _cut(stderr), exit_code=exit_code)
    # chyby prekladu prichádzajú v poli error, program sa vtedy nespustil
    if not stdout and _GCC_ERROR.search(stderr):
        return Run("compile_error", compile_output=_cut(stderr), exit_code=exit_code)
    return Run("runtime_error", _cut(stdout), _cut(stderr), exit_code=exit_code)


def _run_local(config, source, stdin):
    gcc = shutil.which("gcc")
    if not gcc:
        raise CompilerError("gcc not found")
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "main.c")
        exe = os.path.join(tmp, "main.exe" if os.name == "nt" else "main")
        with open(src, "w", encoding="utf-8") as f:
            f.write(source)
        comp = subprocess.run([gcc, "-O0", "-o", exe, src, "-lm"], capture_output=True, text=True, timeout=60)
        if comp.returncode != 0:
            return Run("compile_error", compile_output=_cut(comp.stderr.replace(src, "main.c")))
        try:
            proc = subprocess.run([exe], input=stdin, capture_output=True, text=True, timeout=10, cwd=tmp)
        except subprocess.TimeoutExpired as exc:
            return Run("timeout", stdout=_cut(exc.stdout or ""))
        status = "ok" if proc.returncode == 0 else "runtime_error"
        return Run(status, _cut(proc.stdout), _cut(proc.stderr), _cut(comp.stderr), proc.returncode)


_PROVIDERS = {"onlinecompiler": _run_onlinecompiler, "judge0": _run_judge0, "jdoodle": _run_jdoodle, "local": _run_local}


def run(config, source, stdin=""):
    """Один запуск программы ученика с заданным stdin."""
    fn = _PROVIDERS.get(provider(config))
    if fn is None:
        raise CompilerError(f"unknown provider {provider(config)!r}")
    return fn(config, str(source)[:MAX_SOURCE_CHARS], str(stdin or "")[:MAX_STDIN_CHARS])


# --- проверка тестами ---

def _c_string(text):
    out = []
    for ch in text.encode("utf-8"):
        if ch in (0x22, 0x5C):
            out.append("\\" + chr(ch))
        elif 0x20 <= ch < 0x7F:
            out.append(chr(ch))
        else:
            out.append(f"\\{ch:03o}")
    return '"' + "".join(out) + '"'


def harness(source, inputs, token):
    """Код ученика (main переименован) + своя main, которая запускает каждый тест в отдельном процессе."""
    items = ",\n  ".join(_c_string(s) for s in inputs) or '""'
    return f"""#define main fiix_user_main
#line 1
{source}
#undef main
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <signal.h>
#include <unistd.h>
#include <sys/types.h>
#include <sys/wait.h>
static const char *const fiix_inputs[] = {{
  {items}
}};
int main(int argc, char **argv) {{
  int (*fiix_fn)(int, char **) = (int (*)(int, char **))fiix_user_main;
  int fiix_n = (int)(sizeof fiix_inputs / sizeof fiix_inputs[0]);
  (void)argc;
  signal(SIGPIPE, SIG_IGN);
  for (int i = 0; i < fiix_n; i++) {{
    int fd[2];
    printf("@@{token}:B:%d@@\\n", i);
    fflush(stdout);
    fflush(stderr);
    if (pipe(fd) != 0) return 3;
    pid_t pid = fork();
    if (pid < 0) return 4;
    if (pid == 0) {{
      close(fd[1]);
      dup2(fd[0], 0);
      close(fd[0]);
      alarm({TEST_SECONDS});
      exit(fiix_fn(1, argv) & 255);
    }}
    close(fd[0]);
    const char *p = fiix_inputs[i];
    size_t left = strlen(p);
    while (left > 0) {{
      ssize_t w = write(fd[1], p, left);
      if (w <= 0) break;
      p += w;
      left -= (size_t)w;
    }}
    close(fd[1]);
    int st = 0;
    waitpid(pid, &st, 0);
    printf("\\n@@{token}:E:%d:%d:%d@@\\n", i, WIFEXITED(st) ? WEXITSTATUS(st) : -1,
           WIFSIGNALED(st) ? WTERMSIG(st) : 0);
    fflush(stdout);
  }}
  return 0;
}}
"""


def _parse(stdout, token, count):
    """Вывод обвязки -> [(stdout теста, код выхода, сигнал)] или None, если меток нет."""
    out = []
    for i in range(count):
        m = re.search(rf"@@{token}:B:{i}@@\n(.*?)\n@@{token}:E:{i}:(-?\d+):(\d+)@@", stdout, re.S)
        if not m:
            return None
        out.append((m.group(1), int(m.group(2)), int(m.group(3))))
    return out


def _judge(test, stdout, status):
    if status in ("timeout", "runtime_error"):
        return TestResult(False, status, _cut(stdout))
    ok = normalize_output(stdout) == normalize_output(test.get("output", ""))
    return TestResult(ok, "ok" if ok else "wrong", _cut(stdout))


def check(config, source, tests):
    """Прогон тестов [{input, output}] над кодом ученика."""
    source = str(source)[:MAX_SOURCE_CHARS]
    inputs = [str(t.get("input", "")) for t in tests]
    if provider(config) != "local":
        token = secrets.token_hex(6)
        res = run(config, harness(source, inputs, token))
        if res.status != "compile_error":
            parsed = _parse(res.stdout, token, len(tests))
            if parsed is not None:
                results = []
                for test, (out, code, sig) in zip(tests, parsed):
                    status = "timeout" if sig == 14 else ("runtime_error" if sig or code else "ok")
                    results.append(_judge(test, out, status))
                return Check("ok", res.compile_output, results)
    # по одному тесту: локально, при ошибке перевода обвязки или если окружение не дало fork()
    results = []
    for i, test in enumerate(tests):
        res = run(config, source, inputs[i])
        if res.status == "compile_error":
            return Check("compile_error", res.compile_output)
        results.append(_judge(test, res.stdout, res.status))
    return Check("ok", "", results)
