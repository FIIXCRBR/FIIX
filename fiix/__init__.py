from datetime import timedelta

from flask import Flask, g, render_template, request

from . import db
from .compiler import enabled as compiler_enabled
from .config import load_config


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.from_mapping(load_config(overrides))
    app.config.update(
        PERMANENT_SESSION_LIFETIME=timedelta(days=30),
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_HTTPONLY=True,
    )
    db.init_app(app)

    from . import admin, auth, views
    from .cli import fiix_cli
    from .i18n import LANG_NAMES, LANGS, current_lang, js_strings, loc, t, trainer_strings
    from .lesson import trainers_in
    from .trainers import assets as trainer_asset_list
    from .lesson import Renderer

    app.register_blueprint(auth.bp)
    app.register_blueprint(admin.bp)
    app.register_blueprint(views.bp)
    app.cli.add_command(fiix_cli)

    app.before_request(auth.load_user)

    # глобальные функции доступны и в макросах, которые рендерятся без контекста (встроенные задачи)
    app.jinja_env.globals.update(t=t, loc=loc, current_lang=current_lang, js_strings=js_strings, csrf_token=auth.csrf_token, LANGS=LANGS,
                                 LANG_NAMES=LANG_NAMES, THEMES=THEMES, FONTS=FONTS,
                                 trainer_strings=trainer_strings, trainers_in=trainers_in,
                                 trainer_asset_list=trainer_asset_list,
                                 compiler_on=lambda: compiler_enabled(app.config))

    @app.context_processor
    def request_globals():
        return {"lang": current_lang(), "user": g.get("user"), "ai_enabled": bool(app.config.get("AI_API_KEY"))}

    if app.config["SECRET_KEY"] == "dev-only-change-me" and not (app.debug or app.testing):
        app.logger.warning("FIIX_SECRET_KEY nie je nastavený: používa sa vývojový kľúč")

    @app.template_filter("md_inline")
    def md_inline(text):
        from markupsafe import Markup
        return Markup(Renderer(t).render_inline(str(text or "")))

    @app.errorhandler(400)
    @app.errorhandler(403)
    @app.errorhandler(404)
    @app.errorhandler(500)
    def error(exc):
        code = getattr(exc, "code", 500)
        if request.path.startswith("/api/"):
            return {"error": str(getattr(exc, "description", exc))}, code
        return render_template("error.html", code=code), code

    return app


# Темы оформления: (id, ключ подписи). "auto" выбирает paper/ink по настройке системы.
THEMES = [
    ("auto", "theme.auto"),
    ("paper", "theme.paper"),
    ("ink", "theme.ink"),
    ("chalk", "theme.chalk"),
    ("sepia", "theme.sepia"),
    ("contrast", "theme.contrast"),
]

# Шрифты для чтения: (id, ключ подписи). Стили в fiix.css ([data-font]), разметка «быстрого чтения» в fiix.js.
FONTS = [
    ("default", "font.default"),
    ("dyslexic", "font.dyslexic"),
    ("fast", "font.fast"),
]
