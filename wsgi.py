"""Точка входа для PythonAnywhere (WSGI). Секреты задаются через env FIIX_* или config.local.json."""
from fiix import create_app

application = create_app()
