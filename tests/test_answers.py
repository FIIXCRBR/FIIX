from fiix.answers import check_part, normalize_text, validate_part


def test_text_normalization():
    assert normalize_text("  Don’t   GO. ") == "don't go"
    assert normalize_text("Hello", case_sensitive=True) == "Hello"


def test_text_check_accepts_alternatives():
    part = {"kind": "text", "answer": ["don't", "do not"]}
    assert check_part(part, "Do not")
    assert check_part(part, "DON’T.")
    assert not check_part(part, "doesn't")
    assert not check_part(part, "")
    assert not check_part(part, ["don't"])


def test_text_case_sensitive():
    part = {"kind": "text", "answer": "London", "case_sensitive": True}
    assert check_part(part, "London")
    assert not check_part(part, "london")


def test_choice_and_multi():
    choice = {"kind": "choice", "options": ["is", "are"], "answer": "is"}
    assert check_part(choice, "is") and not check_part(choice, "are") and not check_part(choice, ["is"])
    multi = {"kind": "multi", "options": ["1", "2", "3"], "answer": ["1", "3"]}
    assert check_part(multi, ["3", "1"])
    assert not check_part(multi, ["1"])
    assert not check_part(multi, "1")


def test_validate_part():
    assert validate_part({"kind": "text", "answer": "x"}) == []
    assert validate_part({"kind": "bogus", "answer": "x"})
    assert validate_part({"kind": "text"})
    assert validate_part({"kind": "choice", "options": ["a", "b"], "answer": "c"})
    assert validate_part({"kind": "choice", "options": ["a", "b"], "answer": ["a", "b"]})
    assert validate_part({"kind": "multi", "options": ["a"], "answer": "a"})
