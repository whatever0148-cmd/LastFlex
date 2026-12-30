"""Exhaustively check LastFlex against ordered Cartesian products of five pools."""

import json
import subprocess
from itertools import combinations, combinations_with_replacement, product
from pathlib import Path

NAMES = tuple("ABCDEF")
CLASSES = ("already_broken", "one_ban_fragile", "robust_to_one")


def minimum_bans(pools, lineups):
    singles = {name: [row for row in lineups if name not in row] for name in NAMES}
    if not lineups:
        return 0, singles
    if not all(singles.values()):
        return 1, singles

    # Every single ban fails. Removing both picks of role zero empties it.
    if len(set(pools[0])) != 2 or any(set(pools[0]).isdisjoint(row) for row in lineups):
        raise ValueError(f"Invalid two-ban witness for {pools}")
    return 2, singles


def verify(pools, removed, lineups, result):
    minimum, singles = minimum_bans(pools, lineups)
    expected = lineups[0] if lineups else None
    cut = result["cut"]
    if (type(result["bans"]) is not int or result["bans"] != minimum
            or result["lineup"] != expected
            or not isinstance(cut, list) or len(cut) != minimum
            or len(set(cut)) != minimum or not set(cut) <= set(NAMES) - set(removed)
            or any(set(cut).isdisjoint(row) for row in lineups)):
        raise ValueError(f"{pools} removed={removed!r}: expected {minimum} bans, "
                         f"lineup={expected}, got {result}")
    return minimum, singles


def main():
    # Permuting role indices preserves the set of bans that break every lineup.
    cases = list(combinations_with_replacement(combinations(NAMES, 2), 5))
    probe = Path(__file__).with_name("probe.cjs")
    output = subprocess.check_output(
        ["node", str(probe)], text=True, input=json.dumps({"cases": cases, "names": NAMES})
    )
    results = json.loads(output)
    if len(cases) != 11628 or len(results) != len(cases):
        raise ValueError(f"Unexpected coverage: {len(cases)} cases, {len(results)} results")

    counts = dict.fromkeys(CLASSES, 0)
    examples = {}
    single_checks = 0
    for pools, states in zip(cases, results):
        if len(states) != 1 + len(NAMES):
            raise ValueError(f"Incomplete probe for {pools}")
        lineups = [list(row) for row in product(*pools) if len(set(row)) == 5]
        minimum, singles = verify(pools, "", lineups, states[0])
        for name, state in zip(NAMES, states[1:]):
            verify(pools, name, singles[name], state)
            single_checks += 1

        category = CLASSES[minimum]
        counts[category] += 1
        examples.setdefault(category, {"pools": ["".join(pool) for pool in pools], **states[0]})

    if not all(counts.values()):
        raise ValueError(f"Missing category: {counts}")
    print(json.dumps({"cases": len(cases), "single_checks": single_checks,
                      "counts": counts, "examples": examples, "status": "PASS"},
                     indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
