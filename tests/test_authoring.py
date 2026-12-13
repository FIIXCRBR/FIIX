"""Картинки и аудио из media/, проверка TODO, команды-заготовки."""
from fiix.content import load_catalog
from fiix.lesson import media_refs, render_markdown


def test_media_links_rewritten():
    html = render_markdown("![x](media/a.png)\n\n::: audio b.mp3\n", lambda k: k, base="/en/u1/")
    assert 'src="/en/u1/media/a.png"' in html
    assert '<audio class="audio" controls preload="none" src="/en/u1/media/b.mp3">' in html
    assert media_refs("![x](media/a.png) <img src=\"media/c.svg\">\n::: audio media/b.mp3\n") == {
        "a.png", "c.svg", "b.mp3"}


def test_media_served_and_checked(client, content_dir):
    lesson = content_dir / "demo/u1/lesson.sk.md"
    lesson.write_text(lesson.read_text(encoding="utf-8") + "\n![obr](media/pic.png)\n\n::: audio missing.mp3\n",
                      encoding="utf-8")
    (content_dir / "demo/u1/media").mkdir()
    (content_dir / "demo/u1/media/pic.png").write_bytes(b"\x89PNG")
    (content_dir / "demo/u1/media/secret.pdf").write_bytes(b"%PDF")
    errors = " | ".join(str(i) for i in load_catalog(content_dir).errors)
    assert "missing.mp3" in errors and "pic.png" not in errors

    assert client.get("/demo/u1/media/pic.png").data == b"\x89PNG"
    assert client.get("/demo/u1/media/secret.pdf").status_code == 404
    assert client.get("/demo/u1/media/../unit.yaml").status_code == 404
    assert 'src="/demo/u1/media/pic.png"' in client.get("/demo/u1/").data.decode()


def test_task_media(client, content_dir):
    folder = content_dir / "demo/u1/tasks/t-embed"
    (folder / "media").mkdir()
    (folder / "media/x.png").write_bytes(b"img")
    st = folder / "statement.sk.md"
    st.write_text("![x](media/x.png)\n", encoding="utf-8")
    assert client.get("/demo/u1/t-embed/media/x.png").data == b"img"
    # встроенная в урок задача ссылается на свою папку, а не на папку урока
    assert 'src="/demo/u1/t-embed/media/x.png"' in client.get("/demo/u1/").data.decode()


def test_scaffolding_commands(app, content_dir):
    runner = app.test_cli_runner()
    assert runner.invoke(args=["fiix", "new-subject", "eng", "--icon", "EN"]).exit_code == 0
    assert runner.invoke(args=["fiix", "new-unit", "eng", "tenses"]).exit_code == 0
    assert runner.invoke(args=["fiix", "new-task", "eng", "tenses", "t1"]).exit_code == 0
    r = runner.invoke(args=["fiix", "new-task", "eng", "tenses", "t2", "--embedded"])
    assert "::: task t2" in r.output
    assert runner.invoke(args=["fiix", "new-task", "eng", "tenses", "t1"]).exit_code != 0
    assert runner.invoke(args=["fiix", "new-unit", "eng", "Bad Id"]).exit_code != 0

    cat = load_catalog(content_dir)
    unit = cat.subject("eng").unit("tenses")
    assert [t.id for t in unit.tasks] == ["t1"]
    assert any("TODO" in i.message for i in cat.errors)

    r = runner.invoke(args=["fiix", "check"])
    assert r.exit_code == 1 and "TODO" in r.output


def test_stamp(app, content_dir):
    uk = content_dir / "demo/u1/lesson.uk.md"
    (content_dir / "demo/u1/lesson.sk.md").write_text("# Nové\n\n::: task t-embed\n", encoding="utf-8")
    assert load_catalog(content_dir).subject("demo").unit("u1").lesson("uk").stale
    assert app.test_cli_runner().invoke(args=["fiix", "stamp", str(uk)]).exit_code == 0
    assert not load_catalog(content_dir).subject("demo").unit("u1").lesson("uk").stale
    assert "# Урок" in uk.read_text(encoding="utf-8")


def test_option_labels_and_bad_prompt(client, content_dir):
    task = content_dir / "demo/u1/tasks/t-text/task.yaml"
    task.write_text(
        "title: {sk: Test, uk: Тест}\nsource: test fixture\nparts:\n"
        "  - {id: a, kind: choice, prompt: 'Platí?', options: [áno, nie], answer: áno,\n"
        "     option_labels: {uk: [так, ні]}}\n"
        "  - {id: b, kind: text, prompt: '[[1 2; 3]]', answer: '4'}\n",
        encoding="utf-8")
    errors = " | ".join(str(i) for i in load_catalog(content_dir).errors)
    assert "časť 'b'" in errors and "časť 'a'" not in errors


def test_option_labels_shown_in_language(client, content_dir):
    from conftest import csrf
    task = content_dir / "demo/u1/tasks/t-text/task.yaml"
    task.write_text(
        "title: {sk: Test, uk: Тест}\nsource: test fixture\nparts:\n"
        "  - {id: a, kind: choice, prompt: 'Platí?', options: [áno, nie], answer: áno,\n"
        "     option_labels: {uk: [так, ні]}}\n",
        encoding="utf-8")
    client.get("/lang/uk?next=/")
    page = client.get("/demo/u1/t-text/").data.decode()
    assert "так" in page and 'value="áno"' in page
    resp = client.post("/api/answers/demo/t-text", json={"part": "a"}, headers={"X-CSRF-Token": csrf(client)})
    assert resp.get_json()["answers"]["a"]["html"] == "так"


def test_yaml_keys_are_strings():
    from fiix.i18n import bad_keys
    assert bad_keys() == []
