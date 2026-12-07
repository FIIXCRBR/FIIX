CREATE TABLE users (
    id            INTEGER PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Одноразовые ссылки сброса пароля, которые выдаёт админ. Хранится только хэш токена.
CREATE TABLE password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    used_at    TEXT
);

-- Каждая попытка ответа на часть задачи.
CREATE TABLE attempts (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_key   TEXT NOT NULL,          -- "<subject>/<task-id>"
    part_id    TEXT NOT NULL,
    answer     TEXT NOT NULL,
    correct    INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX attempts_user_task ON attempts (user_id, task_key);

-- Части, решённые хотя бы раз: из них считается прогресс «3/5».
CREATE TABLE solved_parts (
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_key  TEXT NOT NULL,
    part_id   TEXT NOT NULL,
    solved_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, task_key, part_id)
);
