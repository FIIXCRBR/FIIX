"""Úlohy v C: kontrola obsahu, API spustenia a kontroly (kompilátor nahradený), obvod pre fork()."""
import shutil

import pytest

from fiix import compiler, create_app
from fiix.content import load_catalog

from conftest import csrf, register

TASK = """title: {sk: Súčet, uk: Сума}
source: test fixture
parts:
  - id: a
    kind: code
    prompt: {sk: Program, uk: Програма}
    starter: "#include <stdio.h>\\n"
    answer: "#include <stdio.h>\\nint main(void) { int a, b; scanf(\\"%d %d\\", &a, &b); printf(\\"%d\\\\n\\", a + b); return 0; }\\n"
    tests:
      - {input: "1 2\\n", output: "3\\n", sample: true}
      - {input: "10 -4\\n", output: "6\\n"}
"""
GOOD = "#include <stdio.h>\nint main(void) { int a, b; scanf(\"%d %d\", &a, &b); printf(\"%d\\n\", a + b); return 0; }\n"
BAD = "#include <stdio.h>\nint main(void) { int a, b; scanf(\"%d %d\", &a, &b); printf(\"%d\\n\", a - b); return 0; }\n"


@pytest.fixture
def code_content(content_dir):
    d = content_dir / "demo/u1/tasks/t-code"
    d.mkdir()
    (d / "task.yaml").write_text(TASK, encoding="utf-8")
    shutil.copy(content_dir / "demo/u1/tasks/t-text/statement.sk.md", d / "statement.sk.md")
    shutil.copy(content_dir / "demo/u1/tasks/t-text/statement.uk.md", d / "statement.uk.md")
    unit = content_dir / "demo/u1/unit.yaml"
    unit.write_text(unit.read_text(encoding="utf-8").replace("tasks: [t-text]", "tasks: [t-text, t-code]"),
                    encoding="utf-8")
    return content_dir


def make_app(tmp_path, content, **cfg):
    return create_app({"TESTING": True, "SECRET_KEY": "test", "DATABASE": str(tmp_path / "t.sqlite"),
                       "CONTENT_DIR": str(content), "COMPILER_PROVIDER": "", "COMPILER_API_KEY": "",
                       **cfg})


def test_code_part_loads_without_errors(code_content):
    cat = load_catalog(code_content)
    assert not cat.errors, cat.errors
    assert cat.task("demo", "t-code").parts[0]["kind"] == "code"


def test_code_part_needs_tests(code_content):
    path = code_content / "demo/u1/tasks/t-code/task.yaml"
    path.write_text(TASK.split("    tests:")[0], encoding="utf-8")
    assert any("tests" in i.message for i in load_catalog(code_content).errors)


def test_page_has_editor_and_hides_tests(tmp_path, code_content):
    client = make_app(tmp_path, code_content).test_client()
    page = client.get("/demo/u1/t-code/").data.decode()
    assert "data-code" in page and "data-run-url" in page
    assert "10 -4" not in page and "a + b" not in page


def test_check_without_compiler(tmp_path, code_content):
    client = make_app(tmp_path, code_content).test_client()
    token = csrf(client)
    resp = client.post("/api/check/demo/t-code", json={"answers": {"a": GOOD}}, headers={"X-CSRF-Token": token})
    assert resp.status_code == 503


def test_check_and_run_with_fake_compiler(tmp_path, code_content, monkeypatch):
    def fake_check(config, source, tests):
        ok = "a + b" in source
        return compiler.Check("ok", "", [compiler.TestResult(ok, "ok" if ok else "wrong", "x") for _ in tests])

    monkeypatch.setattr(compiler, "check", fake_check)
    monkeypatch.setattr(compiler, "run", lambda config, source, stdin="": compiler.Run("ok", stdout="echo:" + stdin))
    client = make_app(tmp_path, code_content, COMPILER_API_KEY="k").test_client()
    register(client)
    token = csrf(client)
    url = "/api/check/demo/t-code"
    bad = client.post(url, json={"answers": {"a": BAD}}, headers={"X-CSRF-Token": token}).get_json()
    assert bad["results"] == {"a": False}
    tests = bad["code"]["a"]["tests"]
    assert tests[0]["sample"] and tests[0]["expected"] == "3\n"
    assert "expected" not in tests[1] and "input" not in tests[1]
    good = client.post(url, json={"answers": {"a": GOOD}}, headers={"X-CSRF-Token": token}).get_json()
    assert good["results"] == {"a": True} and good["solved"] == 1
    run = client.post("/api/run/demo/t-code", json={"code": GOOD, "stdin": "5"}, headers={"X-CSRF-Token": token})
    assert run.get_json()["stdout"] == "echo:5"
    assert client.post("/api/run/demo/t-text", json={"code": GOOD},
                       headers={"X-CSRF-Token": token}).status_code == 404
    ans = client.post("/api/answers/demo/t-code", json={}, headers={"X-CSRF-Token": token}).get_json()
    assert "<pre" in ans["answers"]["a"]["html"] and "&lt;stdio.h&gt;" in ans["answers"]["a"]["html"]


def test_run_requires_login(tmp_path, code_content):
    client = make_app(tmp_path, code_content, COMPILER_API_KEY="k").test_client()
    token = csrf(client)
    resp = client.post("/api/run/demo/t-code", json={"code": GOOD}, headers={"X-CSRF-Token": token})
    assert resp.status_code == 403


def test_normalize_output():
    assert compiler.normalize_output("1 \r\n2\n\n") == compiler.normalize_output("1\n2")
    assert compiler.normalize_output("1\n2") != compiler.normalize_output("1\n3")


needs_gcc = pytest.mark.skipif(shutil.which("gcc") is None, reason="gcc nie je nainštalované")


@needs_gcc
@pytest.mark.skipif(not hasattr(__import__("os"), "fork"), reason="obvod potrebuje POSIX")
def test_harness_runs_all_tests_in_one_go(monkeypatch):
    calls = []

    def local(config, source, stdin):
        calls.append(source)
        return compiler._run_local(config, source, stdin)

    monkeypatch.setitem(compiler._PROVIDERS, "onlinecompiler", local)
    cfg = {"COMPILER_API_KEY": "k"}
    tests = [{"input": "1 2\n", "output": "3"}, {"input": "5 5", "output": "11"}, {"input": "\"\\ é", "output": "0"}]
    res = compiler.check(cfg, GOOD, tests)
    assert [t.ok for t in res.tests] == [True, False, False] and len(calls) == 1
    err = compiler.check(cfg, "int main(void) { return x; }\n", tests)
    assert err.status == "compile_error" and "main.c:1:" in err.compile_output


def test_onlinecompiler_request_and_statuses(monkeypatch):
    sent = []
    answers = iter([
        {"output": "3\n", "error": "", "status": "success", "exit_code": 0},
        {"output": "", "error": "code.c:1:22: error: 'x' undeclared", "status": "error", "exit_code": 1},
        {"output": "1", "error": "", "status": "error", "exit_code": 124},
        {"output": "", "error": "Segmentation fault", "status": "error", "exit_code": 139},
    ])

    def fake_post(url, payload, headers, timeout):
        sent.append((url, payload, headers))
        return next(answers)

    monkeypatch.setattr(compiler, "_post", fake_post)
    cfg = {"COMPILER_API_KEY": "k"}
    assert compiler.provider(cfg) == "onlinecompiler"
    run = compiler.run(cfg, GOOD, "1 2")
    assert run.status == "ok" and run.stdout == "3\n"
    url, payload, headers = sent[0]
    assert url == "https://api.onlinecompiler.io/api/run-code-sync/" and headers == {"Authorization": "k"}
    assert payload["compiler"] == "gcc-15" and payload["code"] == GOOD and payload["input"] == "1 2"
    err = compiler.run(cfg, GOOD)
    assert err.status == "compile_error" and err.compile_output.startswith("main.c:1:22:")
    assert compiler.run(cfg, GOOD).status == "timeout"
    assert compiler.run(cfg, GOOD).status == "runtime_error"


@needs_gcc
def test_local_provider():
    res = compiler.check({"COMPILER_PROVIDER": "local"}, GOOD, [{"input": "2 2", "output": "4\n"}])
    assert res.passed


@needs_gcc
def test_reference_solutions_pass_their_tests():
    """Vzorové riešenia všetkých úloh v C v content/ prejdú vlastnými testami (lokálny gcc)."""
    from pathlib import Path
    cat = load_catalog(Path(__file__).resolve().parent.parent / "content")
    parts = [(task.key, p) for task in cat.tasks.values() for p in task.parts if p["kind"] == "code"]
    assert parts
    for key, part in parts:
        res = compiler.check({"COMPILER_PROVIDER": "local"}, part["answer"], part["tests"])
        assert res.passed, (key, res)
