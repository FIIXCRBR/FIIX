"""Реестр тренажёров: имя из `::: trainer <имя>` -> какие файлы нужны странице.

js    — fiix/static/js/trainers/<файл>.js (core.js подключается всегда первым)
css   — fiix/static/css/<файл>.css (trainers.css подключается всегда)
text  — группы текстов fiix/i18n/trainers/<группа>.<lang>.yaml (common — всегда)
"""

_GRAPH = {"js": ["graphs", "graphs2", "tgmount"], "css": ["graphs"], "text": ["tg", "tg2", "graphs"]}


def _alg(js):
    return {"js": [js], "css": [], "text": [js]}


TRAINERS = {
    # lineárna algebra
    "gauss": _alg("gauss"),
    "inverzna": {"js": ["gauss"], "css": [], "text": ["gauss", "inverzna"]},
    "nasobenie": {"js": ["matice"], "css": [], "text": ["nas"]},
    "determinant": {"js": ["cramer"], "css": [], "text": ["det", "cramer"]},
    "cramer": {"js": ["cramer"], "css": [], "text": ["det", "cramer"]},
    "lu": _alg("lu"),
    "transformacie": {"js": ["tr3d"], "css": [], "text": ["tr"]},
    "vlastne-cisla": {"js": ["eig"], "css": [], "text": ["eig"]},
    # teória grafov (prenesené zo staršieho projektu: graphs.js, graphs2.js)
    **{name: _GRAPH for name in (
        "graf", "obrazok",
        "dijkstra", "dijkstra-demo",
        "kostra", "kostra-demo", "prehladavanie",
        "tsp", "hamilton",
        "kriticka-cesta", "eulerizacia", "euler",
        "steiner", "steiner-demo",
        "parovanie", "augmentacia",
    )},
    # nové tréneri nad vykresľovaním grafov
    "toky": _alg("toky"),
    "gale-shapley": _alg("gs"),
}


def _merge(*names):
    out = {"js": [], "css": [], "text": []}
    for name in names:
        for kind in out:
            out[kind] += [x for x in TRAINERS[name][kind] if x not in out[kind]]
    return out


# písomka nanečisto: všetky tréneri, z ktorých sa skladá, a nakoniec samotná písomka
TRAINERS["pisomka"] = _merge("gauss", "inverzna", "nasobenie", "cramer", "lu", "transformacie", "vlastne-cisla",
                             "toky", "gale-shapley", "dijkstra")
TRAINERS["pisomka"]["js"].append("pisomka")
TRAINERS["pisomka"]["css"].append("pisomka")
TRAINERS["pisomka"]["text"].append("px")


def assets(names):
    """Списки js, css и групп текстов для набора тренажёров (без повторов, в порядке подключения)."""
    out = {"js": ["core"], "css": ["trainers"], "text": ["common"]}
    for name in names:
        spec = TRAINERS.get(name)
        if not spec:
            continue
        for kind in out:
            for item in spec[kind]:
                if item not in out[kind]:
                    out[kind].append(item)
    return out
