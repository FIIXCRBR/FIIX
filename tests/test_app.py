import re
from pathlib import Path

from conftest import csrf, make_admin, register

from fiix import THEMES

CHECK = "/api/check/demo/t-text"


def test_pages_render(client):
    assert b"Demo" in client.get("/").data
    assert client.get("/demo/").status_code == 200
    page = client.get("/demo/u1/").data.decode()
    assert "data-quiz" in page and 'data-task' in page and "Vložená úloha" in page
    page = client.get("/demo/u1/t-text/").data.decode()
    assert "Zadanie." in page and "do not" not in page  # правильные ответы в HTML не попадают
    assert client.get("/demo/u1/t-embed/").status_code == 200
    assert client.get("/demo/nope/").status_code == 404
    assert client.get("/demo/u1/missing/").status_code == 404


def test_language_switch(client):
    resp = client.get("/lang/uk?next=/demo/u1/")
    assert resp.status_code == 302 and resp.headers["Location"].endswith("/demo/u1/")
    page = client.get("/demo/u1/").data.decode()
    assert "Урок" in page and 'lang="uk"' in page
    assert client.get("/lang/uk?next=//evil.example").headers["Location"] == "/"
    assert client.get("/lang/ru").status_code == 404


def test_check_requires_csrf(client):
    assert client.post(CHECK, json={"answers": {"a": "x"}}).status_code == 400


def test_guest_check_not_saved(client):
    token = csrf(client)
    data = client.post(CHECK, json={"answers": {"a": "do not", "b": "are"}},
                       headers={"X-CSRF-Token": token}).get_json()
    assert data["results"] == {"a": True, "b": False}
    assert data["saved"] is False and data["total"] == 3


def test_answers_endpoint(client):
    url = CHECK.replace("/api/check/", "/api/answers/")
    assert client.post(url, json={}).status_code == 400
    token = csrf(client)
    one = client.post(url, json={"part": "a"}, headers={"X-CSRF-Token": token}).get_json()
    assert list(one["answers"]) == ["a"] and one["answers"]["a"]["values"] == ["don't", "do not"]
    every = client.post(url, json={}, headers={"X-CSRF-Token": token}).get_json()["answers"]
    assert every["b"]["values"] == ["is"] and every["c"]["values"] == ["1", "3"]
    assert client.post(url, json={"part": "zz"}, headers={"X-CSRF-Token": token}).status_code == 404
    page = client.get(CHECK.replace("/api/check/demo/", "/demo/u1/") + "/").get_data(as_text=True)
    assert "do not" not in page


def test_progress_by_parts(client):
    register(client)
    token = csrf(client)
    h = {"X-CSRF-Token": token}
    data = client.post(CHECK, json={"answers": {"a": "don't", "c": ["1"]}}, headers=h).get_json()
    assert data == {"results": {"a": True, "c": False}, "solved": 1, "total": 3, "saved": True}
    data = client.post(CHECK, json={"answers": {"b": "is", "c": ["1", "3"]}}, headers=h).get_json()
    assert data["solved"] == 3
    # неверный ответ позже не отменяет решённую часть
    data = client.post(CHECK, json={"answers": {"a": "nope"}}, headers=h).get_json()
    assert data["solved"] == 3
    assert "3/3" in client.get("/demo/u1/").data.decode()


def test_auth_flow(client):
    assert register(client).status_code == 302
    token = csrf(client)
    client.post("/logout", data={"csrf": token})
    token = csrf(client)
    bad = client.post("/login", data={"csrf": token, "username": "anna", "password": "wrong-pass"})
    assert "Nesprávne" in bad.data.decode()
    ok = client.post("/login?next=/demo/", data={"csrf": token, "username": "ANNA", "password": "heslo1234"})
    assert ok.headers["Location"] == "/demo/"


def test_register_validation(client):
    assert "aspoň 8" in register(client, password="short").data.decode()
    register(client)
    client.post("/logout", data={"csrf": csrf(client)})
    assert "obsadené" in register(client, username="Anna").data.decode()


def test_admin_and_reset(app, client):
    register(client, "boss")
    assert client.get("/admin/").status_code == 403
    make_admin(app, "boss")
    page = client.get("/admin/").data.decode()
    assert "Chyby: 0" in page and "boss" in page

    other = app.test_client()
    register(other, "eva")
    token = csrf(client)
    resp = client.post("/admin/users/2/reset", data={"csrf": token}, follow_redirects=True)
    link = resp.data.decode().split("http://localhost")[1].split("<")[0].strip()
    assert link.startswith("/reset/")

    guest = app.test_client()
    assert guest.get(link).status_code == 200
    t = csrf(guest)
    guest.post(link, data={"csrf": t, "password": "noveheslo1", "password2": "noveheslo1"})
    assert guest.get(link).status_code == 404  # ссылка одноразовая
    fresh = app.test_client()
    t = csrf(fresh)
    ok = fresh.post("/login", data={"csrf": t, "username": "eva", "password": "noveheslo1"})
    assert ok.status_code == 302


def test_ui_strings_complete():
    from fiix.i18n import missing_keys
    assert missing_keys() == {"uk": []}


def test_font_switch(client):
    page = client.get("/demo/u1/").data.decode()
    assert "data-font-select" in page and 'value="dyslexic"' in page and 'value="fast"' in page
    assert "Rýchle čítanie" in page
    client.get("/lang/uk?next=/")
    assert "Швидке читання" in client.get("/demo/u1/").data.decode()
    resp = client.get("/static/fonts/opendyslexic/OpenDyslexic-Regular.woff2")
    assert resp.status_code == 200 and resp.data[:4] == b"wOF2"
    resp.close()


def test_brand_assets(client):
    """Логотип и иконки: файлы на месте, у каждой темы своя картинка логотипа в fiix.css."""
    page = client.get("/").get_data(as_text=True)
    assert 'class="brand-logo"' in page
    static = Path(__file__).resolve().parent.parent / "fiix" / "static"
    icons = re.findall(r'rel="(?:icon|apple-touch-icon)" href="/static/([^"?]+)', page)
    assert len(icons) == 3
    for name in icons:
        assert (static / name).is_file(), name
    css = (static / "css" / "fiix.css").read_text(encoding="utf-8")
    for theme, _ in THEMES:
        if theme != "auto":
            assert (static / "img" / "logo" / f"fiix-{theme}.webp").is_file(), theme
            assert f"fiix-{theme}.webp" in css, theme


def test_mascot(client):
    """Маскот: у каждой темы свой лист спрайтов одного размера, позы из шаблонов описаны в fiix.css."""
    root = Path(__file__).resolve().parent.parent / "fiix"
    css = (root / "static" / "css" / "fiix.css").read_text(encoding="utf-8")
    sizes = set()
    for theme, _ in THEMES:
        if theme != "auto":
            data = (root / "static" / "img" / "mascot" / f"mascot-{theme}.webp").read_bytes()
            assert data[12:16] == b"VP8L", theme  # без потерь
            sizes.add(int.from_bytes(data[21:25], "little") & 0xFFFFFFF)  # ширина и высота по 14 бит
            assert f"mascot-{theme}.webp" in css, theme
    assert len(sizes) == 1
    used = {m for f in (root / "templates").rglob("*.html")
            for m in re.findall(r"mascot-(\w+)", f.read_text(encoding="utf-8"))}
    assert used == {"mini", "sit", "hug", "wave", "oops", "cheer", "face"}
    for pose in used | {"think"}:
        assert f".mascot-{pose} {{" in css, pose
    for url, pose in (("/", "sit"), ("/login", "wave"), ("/register", "wave"), ("/login", "mini"), ("/nic/", "hug")):
        assert f"mascot-{pose}" in client.get(url).get_data(as_text=True), url
