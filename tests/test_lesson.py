import pytest

from fiix.lesson import LessonError, render_markdown


def t(key):
    return f"<{key}>"


def test_containers():
    html = render_markdown("A\n\n::: tip\n**B**\n:::\n\n::: solution Postup\nC\n:::\n", t)
    assert '<aside class="box box-tip"><p><strong>B</strong></p>' in html
    assert "<summary>Postup</summary>" in html
    assert "FIIXSLOT" not in html


def test_nested_containers():
    html = render_markdown("::: solution\nX\n\n::: tip\nY\n:::\n:::\n", t)
    assert html.index("<details") < html.index("box-tip") < html.index("</details>")


def test_quiz():
    html = render_markdown("::: quiz\nQ?\n- [ ] no\n- [x] *yes*\n> because\n:::\n", t)
    assert 'data-ok="1"' in html and 'data-ok="0"' in html
    assert 'type="radio"' in html and "<em>yes</em>" in html
    assert "because" in html and "hidden" in html


def test_quiz_multi_uses_checkboxes():
    html = render_markdown("::: quiz\nQ\n- [x] a\n- [x] b\n- [ ] c\n:::\n", t)
    assert 'type="checkbox"' in html and "&lt;quiz.pick_many&gt;" not in html


def test_task_embed_and_code_fence():
    html = render_markdown("```\n::: tip\n```\n\n::: task abc\n", t, embed_task=lambda i: f"<div>T:{i}</div>")
    assert "::: tip" in html
    assert "<div>T:abc</div>" in html


def test_errors():
    with pytest.raises(LessonError):
        render_markdown("::: tip\nnever closed\n", t)
    with pytest.raises(LessonError):
        render_markdown("::: quiz\nQ\n- [ ] a\n:::\n", t)
    with pytest.raises(LessonError):
        render_markdown("::: bogus\nx\n:::\n", t)


def test_cards():
    html = render_markdown("::: cards Slovíčka\nlift | elevator\n*flat* | apartment\n:::\n", t)
    assert "data-cards" in html and "Slovíčka" in html
    assert html.count('<span class="card-front">') == 2
    assert "<em>flat</em>" in html and "elevator" in html


def test_cards_errors():
    with pytest.raises(LessonError):
        render_markdown("::: cards\nno separator\n:::\n", t)
    with pytest.raises(LessonError):
        render_markdown("::: cards\n:::\n", t)


def test_inline_matrix():
    from fiix.lesson import Renderer
    html = render_markdown("A [[1 2 | 3; 4 -5/2 | 6]] `[[x]]`\n", t)
    assert 'class="mx"' in html and "--mx-cols:3" in html
    assert html.count("mx-bar") == 2 and 'class="fr"' in html and "−" in html
    assert "<code>[[x]]</code>" in html
    assert 'class="mx"' in Renderer(t).render_inline("[[1 0; 0 1]]")
    with pytest.raises(LessonError):
        render_markdown("[[1 2; 3]]\n", t)


def test_trainer_block():
    from fiix.lesson import trainers_in
    html = render_markdown("::: trainer gauss level=2\n", t)
    assert 'data-trainer="gauss"' in html and 'data-opt-level="2"' in html
    assert trainers_in(html, None) == ["gauss"]
    with pytest.raises(LessonError):
        render_markdown("::: trainer nope\n", t)
    with pytest.raises(LessonError):
        render_markdown("::: trainer gauss level\n", t)


def test_trainer_texts_complete():
    from fiix.i18n import trainer_texts
    sk, uk = trainer_texts("sk"), trainer_texts("uk")
    from fiix.trainers import TRAINERS, assets
    groups = {g for spec in TRAINERS.values() for g in spec["text"]}
    assert groups <= {k.split(".")[0] for k in sk}, groups - {k.split(".")[0] for k in sk}
    assert sk and set(sk) == set(uk)
    assert "common.check" in sk and "gauss.title" in sk


def test_stray_asterisks():
    from fiix.lesson import stray_asterisks
    bad = render_markdown("*You**'re always** late!*\n", t)
    good = render_markdown("***You're always** late!* `a * b`\n", t)
    assert stray_asterisks(bad)
    assert stray_asterisks(good) == []
