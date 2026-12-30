# Who checks the checker?

A suggested ban can look convincing and still be wrong. If banning F leaves even one legal lineup, the coach needs to see that lineup. A count of one, on its own, proves very little.

## Two routes to the answer

Codex helped build the browser solver around the 31 groups of roles. A separate coding agent used Python to try the actual combinations of five picks. It calls the shipped JavaScript through a Node probe. That makes the expected answer independent of the algorithm under test.

The verifier checks the number, the assigned lineup and the suggested removals. A bad example is easy to construct. Give the five roles AB, AB, CD, DE and EF. Banning A breaks the first two roles. Banning F leaves A, B, C, D and E available, one per player. The regression suite checks both.

## What PyCharm caught

The practice planner asks a different question. Given one extra pick, how many single bans stop being fatal? The Python test enumerates lineups and tries removal sets in increasing size. PyCharm Community Edition 2025.2.6.5 flagged two issues in that test.

* [Line 29](proof/inspections/PyInconsistentReturnsInspection.xml) had a path that returned nothing.
* [Line 28](proof/inspections/PyShadowingNamesInspection.xml) buried a second meaning of the variable teams.

The first warning exposed an assumption in the fixture. Give the checker a lineup containing B but only allow removals from A. It can exhaust the search without producing a number. A new test expected a clear error. Running it with PyCharm’s bundled Python test runner gave one failure in three tests. The fix checks the supplied universe first, makes a broken fixture fail explicitly and separates assignments from the enclosing variable. The next run passed all three tests. The six tests of the main verifier passed too.

A repeat IDE inspection reported spelling suggestions for labels and names. Both Python warnings were gone. PyCharm’s background package list refresh logged a network warning. The checks use only standard libraries, and the inspection completed. This change catches bad test inputs. It does not establish a defect in a coach’s draft or a performance gain.

## Repeat the check

Open the project in PyCharm. Run the two test files in [proof](proof) as Python unittests with Node on PATH. For the command line inspection, use the IDE’s inspect launcher with the repository root, [inspection profile](proof/profile.xml), a fresh output directory and the proof directory as the inspection scope. The two XML files above are the pre-fix findings. The standard Python test command is in the [README](README.md).

The development workflow used Codex alongside the PyCharm command line inspector, formatter and bundled test runner. No Junie, Air or paid AI subscription was used for the JetBrains steps. The demo uses synthetic narration. The real series replay checks a separate claim about expiring bans.

[Selected runner output](proof/inspections/checks.txt) includes the failing assertion and the successful rerun. Try the same input with the current checker from the repository root.

```sh
cd proof
python3 -B -m unittest test_practice.PracticeTest.test_incomplete_universe
```

The test deliberately passes a set containing B and a removal universe containing only A. It succeeds only if the checker explicitly rejects the incomplete fixture.
