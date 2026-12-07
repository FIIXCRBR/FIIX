"""Прогресс по частям задач: задача решена на «3/5», а не только целиком."""
from .answers import answer_to_text
from .db import get_db


def record(user_id, task_key, results):
    """results: {part_id: (given, correct)}."""
    db = get_db()
    for part_id, (given, ok) in results.items():
        db.execute("INSERT INTO attempts (user_id, task_key, part_id, answer, correct) VALUES (?, ?, ?, ?, ?)",
                   (user_id, task_key, part_id, answer_to_text(given)[:1000], int(ok)))
        if ok:
            db.execute("INSERT OR IGNORE INTO solved_parts (user_id, task_key, part_id) VALUES (?, ?, ?)",
                       (user_id, task_key, part_id))
    db.commit()


def solved_parts(user_id):
    """{task_key: {part_id, ...}} для пользователя (или пусто для гостя)."""
    if user_id is None:
        return {}
    out = {}
    for row in get_db().execute("SELECT task_key, part_id FROM solved_parts WHERE user_id = ?", (user_id,)):
        out.setdefault(row["task_key"], set()).add(row["part_id"])
    return out


def summarize(tasks, solved):
    """(решено частей, всего частей) по набору задач; удалённые из task.yaml части не считаются."""
    done = total = 0
    for task in tasks:
        ids = {p["id"] for p in task.parts}
        total += len(ids)
        done += len(ids & solved.get(task.key, set()))
    return done, total
