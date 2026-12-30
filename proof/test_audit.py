"""Challenge the verifier itself, including one ban that looks plausible."""
from itertools import product
import unittest
from audit import verify


class TestWitness(unittest.TestCase):
    def setUp(self):
        # A and B are shared. F has a substitute. Only some bans break this draft.
        self.pools = ["AB", "AB", "CD", "DE", "EF"]
        self.lineups = [list(row) for row in product(*self.pools) if len(set(row)) == 5]
        self.good = dict(bans=1, lineup=self.lineups[0], cut=["A"])

    def test_valid_certificate(self):
        count, singles = verify(self.pools, "", self.lineups, self.good)
        self.assertEqual(count, 1)
        self.assertFalse(singles["A"])
        self.assertTrue(singles["F"])

    def reject(self, **overrides):
        with self.assertRaises(ValueError):
            verify(self.pools, "", self.lineups, {**self.good, **overrides})

    def test_unrelated_cut(self):
        self.reject(cut=["F"])

    def test_two_champions_is_an_overestimate(self):
        self.reject(bans=2, cut=["A", "B"])

    def test_double_lock(self):
        self.reject(lineup=list("AACDE"))

    def test_truth_value_is_not_a_count(self):
        self.reject(bans=True)

    def test_broken_state(self):
        verify(self.pools, "A", [], dict(bans=0, lineup=None, cut=[]))


if __name__ == "__main__":
    unittest.main()
