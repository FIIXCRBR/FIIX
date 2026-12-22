import pytest

from conftest import csrf, register
from fiix import ai, views

URL = "/api/ai/demo/u1"


@pytest.fixture
def ai_app(app):
    app.config.update(AI_API_KEY="test-key", AI_PER_MINUTE=100, AI_PER_DAY=100)
    views.ai_minute_limiter.hits.clear()
    views.ai_day_limiter.hits.clear()
    return app


@pytest.fixture
def calls(monkeypatch):
    sent = []

    def fake_post(url, payload, api_key, timeout):
        sent.append({"url": url, "payload": payload, "key": api_key})
        return {"choices": [{"message": {"content": "<think>x</think>Skús si pozrieť zápor.",
                                         "reasoning_content": "secret reasoning"}}]}

    monkeypatch.setattr(ai, "_post", fake_post)
    return sent


def ask(client, token, **body):
    body.setdefault("messages", [{"role": "user", "content": "Pomôž"}])
    return client.post(URL, json=body, headers={"X-CSRF-Token": token})


def test_button_hidden_without_key(client):
    assert "data-ai" not in client.get("/demo/u1/t-text/").data.decode()


def test_button_and_no_key_in_html(ai_app, calls):
    client = ai_app.test_client()
    page = client.get("/demo/u1/t-text/").data.decode()
    assert "data-ai-toggle" in page and 'data-ai-task="t-text"' in page
    assert "test-key" not in page
    assert "data-ai-form" not in page  # гостю предлагается войти
    assert "data-ai-toggle" in client.get("/demo/u1/").data.decode()


def test_guest_needs_login(ai_app, calls):
    client = ai_app.test_client()
    assert ask(client, csrf(client)).status_code == 403
    assert not calls


def test_task_hint_context(ai_app, calls):
    client = ai_app.test_client()
    register(client)
    token = csrf(client)
    assert client.post(URL, json={}).status_code == 400  # без CSRF
    resp = ask(client, token, task="t-text", answers={"a": "dont"})
    assert resp.status_code == 200
    assert resp.get_json() == {"reply": "Skús si pozrieť zápor.", "html": "<p>Skús si pozrieť zápor.</p>\n"}
    payload = calls[0]["payload"]
    assert calls[0]["url"] == "https://integrate.api.nvidia.com/v1/chat/completions"
    assert calls[0]["key"] == "test-key"
    system = payload["messages"][0]["content"]
    assert "Zadanie." in system and "Napíš don't" in system and "student's current answer: dont" in system
    assert "do not" not in system  # правильный ответ из task.yaml модели не отправляется
    assert "Slovenčina" in system
    assert payload["messages"][1:] == [{"role": "user", "content": "Pomôž"}]
    assert payload["model"] == "nvidia/nemotron-3-ultra-550b-a55b"
    assert payload["chat_template_kwargs"] == {"enable_thinking": True}


def test_lesson_context_and_language(ai_app, calls):
    client = ai_app.test_client()
    register(client)
    client.get("/lang/uk?next=/")
    token = csrf(client)
    assert ask(client, token).status_code == 200
    system = calls[0]["payload"]["messages"][0]["content"]
    assert "Українська" in system and "::: task" not in system


def test_bad_requests(ai_app, calls):
    client = ai_app.test_client()
    register(client)
    token = csrf(client)
    assert ask(client, token, messages=[]).status_code == 400
    assert ask(client, token, messages=[{"role": "system", "content": "x"}]).status_code == 400
    assert ask(client, token, task="nope").status_code == 404
    assert client.post("/api/ai/demo/nope", json={"messages": [{"role": "user", "content": "a"}]},
                       headers={"X-CSRF-Token": token}).status_code == 404
    assert not calls


def test_rate_limit(ai_app, calls):
    ai_app.config.update(AI_PER_MINUTE=2)
    client = ai_app.test_client()
    register(client)
    token = csrf(client)
    assert [ask(client, token).status_code for _ in range(3)] == [200, 200, 429]


def test_upstream_error(ai_app, monkeypatch):
    def boom(*args):
        raise OSError("no route")
    monkeypatch.setattr(ai, "_post", boom)
    client = ai_app.test_client()
    register(client)
    resp = ask(client, csrf(client))
    assert resp.status_code == 502 and "test-key" not in resp.data.decode()


def test_clean_history():
    long = "x" * 5000
    hist = ai.clean_history([{"role": "assistant", "content": "hi"}, {"role": "user", "content": long}])
    assert len(hist) == 1 and len(hist[0]["content"]) < 1600
    assert ai.clean_history([{"role": "user", "content": "a"}, {"role": "assistant", "content": "b"}]) == []
    assert ai.clean_history("nope") == []


def test_reasoning_hidden(monkeypatch):
    monkeypatch.setattr(ai, "_post", lambda *a: {"choices": [{"message": {
        "content": "thinking...\n</think>\n\nOdpoveď.", "reasoning_content": "dlhé úvahy"}}]})
    cfg = {"AI_MODEL": "m", "AI_MAX_TOKENS": 10, "AI_BASE_URL": "u", "AI_API_KEY": "k", "AI_TIMEOUT": 1}
    assert ai.ask(cfg, "sys", [{"role": "user", "content": "q"}]) == "Odpoveď."
    monkeypatch.setattr(ai, "_post", lambda *a: {"choices": [{"message": {
        "content": None, "reasoning_content": "nedokončené úvahy"}}]})
    with pytest.raises(ai.AIError):
        ai.ask(cfg, "sys", [{"role": "user", "content": "q"}])


def test_focus_part_and_embedded_task(ai_app, calls):
    client = ai_app.test_client()
    register(client)
    token = csrf(client)
    # задача на своей странице, вопрос про часть b
    focus = {"type": "task", "id": "t-text", "part": "b", "answers": {"b": "are"}, "page": "task"}
    assert ask(client, token, focus=focus).status_code == 200
    system = calls[-1]["payload"]["messages"][0]["content"]
    assert "part b (choice): She ___ here.  <-- the student is asking about this part" in system
    assert "student's current answer: are" in system and "Lesson text" not in system
    # встроенная задача на странице урока: сначала задача, потом урок
    focus = {"type": "task", "id": "t-embed", "page": "unit"}
    assert ask(client, token, focus=focus).status_code == 200
    system = calls[-1]["payload"]["messages"][0]["content"]
    assert system.index("Task: ") < system.index("Lesson text")
    assert ask(client, token, focus={"type": "task", "id": "nope"}).status_code == 404


def test_focus_quiz(ai_app, calls):
    client = ai_app.test_client()
    register(client)
    token = csrf(client)
    page = client.get("/demo/u1/").data.decode()
    assert 'data-quiz-no="1"' in page and 'data-task-id="t-embed"' in page
    assert ask(client, token, focus={"type": "quiz", "no": 1, "picked": [0]}).status_code == 200
    system = calls[-1]["payload"]["messages"][0]["content"]
    assert "Quiz question 1 from the lesson:\nOtázka?" in system
    assert "1. zle  <-- the student picked this" in system and "2. dobre" in system
    assert "Vysvetlenie" not in system.split("---")[0]  # объяснение (с ответом) в фокус не попадает
    assert ask(client, token, focus={"type": "quiz", "no": 7}).status_code == 404
    assert ask(client, token, focus={"type": "quiz", "no": "1"}).status_code == 404


def test_reply_html_is_safe():
    html = ai.reply_html("**tučne**\n\n- a\n- b\n\n<script>alert(1)</script> [x](javascript:alert(1))")
    assert "<strong>tučne</strong>" in html and "<li>a</li>" in html
    assert "<script>" not in html and "href" not in html
