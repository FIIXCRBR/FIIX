from fiix.content import load_catalog


def test_fixture_is_clean(content_dir):
    cat = load_catalog(content_dir)
    assert [str(i) for i in cat.issues] == []
    subj = cat.subject("demo")
    unit = subj.unit("u1")
    assert [t.id for t in unit.tasks] == ["t-text"]
    assert [t.id for t in unit.embedded] == ["t-embed"]


def test_translation_states(content_dir):
    unit = load_catalog(content_dir).subject("demo").unit("u1")
    uk = unit.lesson("uk")
    assert uk.lang == "uk" and not uk.missing and not uk.stale

    (content_dir / "demo/u1/lesson.sk.md").write_text("# Zmenené\n\n::: task t-embed\n", encoding="utf-8")
    cat = load_catalog(content_dir)
    assert cat.subject("demo").unit("u1").lesson("uk").stale
    assert any(i.level == "warning" and "zastaraný" in i.message for i in cat.issues)

    (content_dir / "demo/u1/lesson.uk.md").unlink()
    cat = load_catalog(content_dir)
    text = cat.subject("demo").unit("u1").lesson("uk")
    assert text.missing and text.lang == "sk"
    assert any(i.level == "error" and "preklad" in i.message for i in cat.errors)


def test_detects_content_errors(content_dir):
    (content_dir / "demo/u1/unit.yaml").write_text(
        "title: {sk: X}\ntasks: [t-text, nope]\n", encoding="utf-8")
    (content_dir / "demo/u1/lesson.sk.md").write_text("::: task ghost\n\n::: tip\nopen\n", encoding="utf-8")
    messages = " | ".join(str(i) for i in load_catalog(content_dir).errors)
    assert "sources" in messages
    assert "jazyk 'uk'" in messages
    assert "'nope'" in messages
    assert "ghost" in messages
    assert "nie je uzavretý" in messages


def test_real_content_has_no_errors():
    from fiix.config import ROOT
    cat = load_catalog(ROOT / "content")
    assert [str(i) for i in cat.errors] == []
