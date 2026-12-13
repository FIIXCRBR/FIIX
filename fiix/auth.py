"""Аккаунты: имя + пароль, роли user/admin, CSRF, сброс пароля по одноразовой ссылке от админа.

Перенесено из старого prep/auth.py; добавлены роли и сброс пароля.
"""
import functools
import hashlib
import re
import secrets
import sqlite3
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

from flask import (Blueprint, abort, current_app, flash, g, jsonify, make_response, redirect,
                   render_template, request, session, url_for)
from werkzeug.security import check_password_hash, generate_password_hash

from .db import get_db
from .i18n import t

bp = Blueprint("auth", __name__)

USERNAME_RE = re.compile(r"^[A-Za-z0-9_.-]{3,32}$")
MIN_PASSWORD = 8


def load_user():
    g.user = None
    uid = session.get("user_id")
    if uid is not None:
        g.user = get_db().execute("SELECT id, username, role FROM users WHERE id = ?", (uid,)).fetchone()
        if g.user is None:
            session.clear()


def csrf_token():
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(32)
    return session["csrf"]


def check_csrf():
    sent = request.form.get("csrf") or request.headers.get("X-CSRF-Token")
    if not sent or not secrets.compare_digest(sent, session.get("csrf", "")):
        abort(400, "CSRF token invalid")


def login_required(view):
    @functools.wraps(view)
    def wrapped(*args, **kwargs):
        if g.user is None:
            return redirect(url_for("auth.login", next=request.full_path))
        return view(*args, **kwargs)
    return wrapped


def admin_required(view):
    @functools.wraps(view)
    @login_required
    def wrapped(*args, **kwargs):
        if g.user["role"] != "admin":
            abort(403)
        return view(*args, **kwargs)
    return wrapped


class RateLimiter:
    """Скользящее окно (по умолчанию минута) на ключ, в памяти процесса."""

    def __init__(self, clock=time.monotonic, window=60):
        self.clock = clock
        self.window = window
        self.hits = defaultdict(deque)

    def allow(self, key, per_minute):
        """per_minute: лимит на одно окно (для window=60 это запросы в минуту)."""
        now = self.clock()
        q = self.hits[key]
        while q and now - q[0] > self.window:
            q.popleft()
        if len(q) >= per_minute:
            return False
        q.append(now)
        return True


login_limiter = RateLimiter()


def safe_next(target):
    if target and target.startswith("/") and not target.startswith("//") and "\\" not in target:
        return target
    return url_for("main.index")


def validate_password(password, password2):
    if len(password) < MIN_PASSWORD:
        return t("auth.err_password_short", n=MIN_PASSWORD)
    if password != password2:
        return t("auth.err_password_mismatch")
    return None


def _login(user_id):
    session.clear()
    session.permanent = True
    session["user_id"] = user_id


@bp.route("/register", methods=["GET", "POST"])
def register():
    if not current_app.config["ALLOW_REGISTRATION"]:
        abort(404)
    if request.method == "POST":
        check_csrf()
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        error = None
        if not USERNAME_RE.match(username):
            error = t("auth.err_username")
        else:
            error = validate_password(password, request.form.get("password2", ""))
        if error is None:
            try:
                db = get_db()
                cur = db.execute("INSERT INTO users (username, password_hash) VALUES (?, ?)",
                                 (username, generate_password_hash(password)))
                db.commit()
            except sqlite3.IntegrityError:
                error = t("auth.err_username_taken")
            else:
                _login(cur.lastrowid)
                return redirect(safe_next(request.args.get("next")))
        flash(error, "error")
    return render_template("auth/form.html", mode="register")


@bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        check_csrf()
        if not login_limiter.allow(request.remote_addr or "?", 10):
            flash(t("error.rate_limit"), "error")
            return render_template("auth/form.html", mode="login"), 429
        username = request.form.get("username", "").strip()
        user = get_db().execute("SELECT id, password_hash FROM users WHERE username = ?", (username,)).fetchone()
        if user and check_password_hash(user["password_hash"], request.form.get("password", "")):
            _login(user["id"])
            return redirect(safe_next(request.args.get("next")))
        flash(t("auth.err_login"), "error")
    return render_template("auth/form.html", mode="login")


@bp.post("/logout")
def logout():
    check_csrf()
    session.clear()
    return redirect(url_for("main.index"))


# --- сброс пароля ---

def _hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()


def _now():
    return datetime.now(timezone.utc).replace(microsecond=0)


def create_reset_token(user_id, hours):
    """Новая ссылка отменяет прежние неиспользованные ссылки этого пользователя."""
    token = secrets.token_urlsafe(32)
    db = get_db()
    db.execute("DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL", (user_id,))
    db.execute("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
               (_hash_token(token), user_id, (_now() + timedelta(hours=hours)).isoformat()))
    db.commit()
    return token


def _valid_reset(token):
    row = get_db().execute(
        "SELECT r.token_hash, r.user_id, r.expires_at, r.used_at, u.username FROM password_resets r "
        "JOIN users u ON u.id = r.user_id WHERE r.token_hash = ?", (_hash_token(token),)).fetchone()
    if row is None or row["used_at"] or datetime.fromisoformat(row["expires_at"]) < _now():
        return None
    return row


@bp.route("/reset/<token>", methods=["GET", "POST"])
def reset(token):
    row = _valid_reset(token)
    if row is None:
        return render_template("auth/reset_invalid.html"), 404
    if request.method == "POST":
        check_csrf()
        error = validate_password(request.form.get("password", ""), request.form.get("password2", ""))
        if error is None:
            db = get_db()
            db.execute("UPDATE users SET password_hash = ? WHERE id = ?",
                       (generate_password_hash(request.form["password"]), row["user_id"]))
            db.execute("UPDATE password_resets SET used_at = ? WHERE token_hash = ?",
                       (_now().isoformat(), row["token_hash"]))
            db.commit()
            _login(row["user_id"])
            flash(t("auth.reset_done"), "ok")
            return redirect(url_for("main.index"))
        flash(error, "error")
    return render_template("auth/form.html", mode="reset", reset_user=row["username"])


def json_error(message, status, **extra):
    return make_response(jsonify(error=message, **extra), status)
