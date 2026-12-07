import shutil
from pathlib import Path

import pytest

from fiix import create_app
from fiix.db import connect

FIXTURE = Path(__file__).parent / "fixtures" / "content"


@pytest.fixture
def content_dir(tmp_path):
    dst = tmp_path / "content"
    shutil.copytree(FIXTURE, dst)
    return dst


@pytest.fixture
def app(tmp_path, content_dir):
    return create_app({
        "TESTING": True,
        "SECRET_KEY": "test",
        "DATABASE": str(tmp_path / "test.sqlite"),
        "CONTENT_DIR": str(content_dir),
    })


@pytest.fixture
def client(app):
    return app.test_client()


def csrf(client):
    client.get("/")
    with client.session_transaction() as s:
        return s["csrf"]


def register(client, username="anna", password="heslo1234"):
    token = csrf(client)
    return client.post("/register", data={"csrf": token, "username": username,
                                          "password": password, "password2": password})


def make_admin(app, username):
    conn = connect(app.config["DATABASE"])
    conn.execute("UPDATE users SET role = 'admin' WHERE username = ?", (username,))
    conn.commit()
    conn.close()
