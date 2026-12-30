"""Check practice rankings by enumerating legal lineups and removal sets."""
import itertools
import json
from pathlib import Path
import random
import subprocess
import unicodedata
import unittest


def key(name):
    return unicodedata.normalize('NFKC', name).strip().lower().replace('’', "'")


def distance(assignments, picks):
    if any(not team <= set(picks) for team in assignments):
        raise ValueError("Fixture has missing picks")
    for size in range(len(picks) + 1):
        for losses in itertools.combinations(picks, size):
            if not any(team.isdisjoint(losses) for team in assignments):
                return size
    raise ValueError("An empty lineup cannot represent a draft")


def brute(pools, prior, bans, bench):
    gone = set(map(key, prior + bans))
    labels = {}
    rows = []
    for pool in pools:
        rows.append(list(dict.fromkeys(labels.setdefault(key(x), x.strip())
                                       for x in pool if key(x) not in gone)))
    names = list(labels.values())

    def lineups(groups):
        return [set(team) for team in itertools.product(*groups)
                if len(set(team)) == len(groups)]

    teams = lineups(rows)
    vulnerable = [x for x in names if all(x in team for team in teams)] if teams else None
    ranked = []
    if teams:
        seen = set()
        for raw in bench.split(','):
            k = key(raw)
            if not k or k in gone or k in seen or ',' in k or len(raw.strip()) > 60:
                continue
            seen.add(k)
            pick = labels.get(k, raw.strip())
            for role, row in enumerate(rows):
                if pick in row:
                    continue
                after = lineups(rows[:role] + [row + [pick]] + rows[role + 1:])
                fixed = [x for x in vulnerable if any(x not in team for team in after)]
                ranked.append(dict(role=role, pick=pick, fixed=fixed,
                                   remaining=[x for x in vulnerable if x not in fixed],
                                   distance=distance(after, set(names + [pick]))))
    ranked.sort(key=lambda r: (-len(r['fixed']), -r['distance']))
    return dict(available=names, distance=distance(teams, names),
                vulnerable=vulnerable, ranked=ranked)


class PracticeTest(unittest.TestCase):
    def compare(self, cases):
        script = """
        const {computePractice} = require('./practice.js');
        const cases = JSON.parse(require('fs').readFileSync(0, 'utf8'));
        console.log(JSON.stringify(cases.map(args => computePractice(...args))));
        """
        output = subprocess.check_output(
            ['node', '-e', script], cwd=Path(__file__).resolve().parents[1],
            input=json.dumps(cases), text=True)
        actual = json.loads(output)
        self.assertEqual(len(actual), len(cases))
        for args, result in zip(cases, actual):
            with self.subTest(args=args):
                self.assertEqual(brute(*args), result)

    def test_incomplete_universe(self):
        # No removal drawn from this broken fixture could ever hit its only lineup.
        with self.assertRaisesRegex(ValueError, "missing picks"):
            distance([{"B"}], {"A"})

    def test_misleading_and_duplicate_choices(self):
        self.compare([
            ([['A'], ['B']], [], [], 'B, C, b, Ｃ, A'),
            ([['A', 'B'], ['A', 'B'], ['C', 'D']], [], [], 'A, C, Z'),
            ([['A', 'B'], ['C', 'D', 'E']], [], [], 'X, C'),
            ([['A'], ['a']], [], [], 'B'),
            ([['Kai’Sa', 'A', 'a'], ['B', 'X']], ['X'], ['Y'], "Kai'Sa, y, x, Z, z"),
            ([[], ['A']], [], [], 'B'),
        ])

    def test_seeded_pools(self):
        rng = random.Random(47)
        cases = []
        for count in range(1, 6):
            for _ in range(20):
                pools = [rng.sample('ABCDEFG', rng.randint(1, 4)) for _ in range(count)]
                cases.append((pools, ['G'], ['F'], 'A, B, C, F, G, X, x'))
        self.compare(cases)


if __name__ == '__main__':
    unittest.main()
