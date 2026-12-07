"""/admin: отчёт проверки контента, пользователи, ссылки сброса пароля."""
from flask import Blueprint, abort, current_app, flash, redirect, render_template, url_for

from .auth import admin_required, check_csrf, create_reset_token
from .db import get_db
from .i18n import missing_keys, t
from .views import catalog

bp = Blueprint("admin", __name__, url_prefix="/admin")


@bp.route("/")
@admin_required
def index():
    users = get_db().execute(
        "SELECT u.id, u.username, u.role, u.created_at, COUNT(s.part_id) AS solved "
        "FROM users u LEFT JOIN solved_parts s ON s.user_id = u.id GROUP BY u.id ORDER BY u.id").fetchall()
    return render_template("admin/index.html", issues=catalog().issues, users=users, ui_missing=missing_keys())


@bp.post("/users/<int:user_id>/reset")
@admin_required
def reset_link(user_id):
    check_csrf()
    user = get_db().execute("SELECT username FROM users WHERE id = ?", (user_id,)).fetchone()
    if user is None:
        abort(404)
    token = create_reset_token(user_id, current_app.config["RESET_LINK_HOURS"])
    link = url_for("auth.reset", token=token, _external=True)
    flash(t("admin.reset_created", user=user["username"], hours=current_app.config["RESET_LINK_HOURS"]) + " " + link,
          "ok")
    return redirect(url_for("admin.index"))
