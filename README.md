# Last Flex

Remove Poppy. Your top player can still lock Gragas. So can your jungler. Who gets him?

Last Flex is an offline rehearsal board for a League of Legends coach preparing for a Full Fearless series. It shows the smallest set of removals that would leave the team without five distinct champions. The highlighted roles explain why. A coach can then test a reserve before spending a scrim on it.

## Try it in a minute

Open [index.html](index.html) in a modern browser. If you’re reading on GitHub, download the source ZIP and open the extracted file. No account, install, API, connection or build step is needed for the board.

1. Start in Game 2 with fictional pools. Rumble and Vi were picked last game. Poppy was banned, so she is back.
2. Choose **Test ban · Poppy**. Top and Jungle have one answer between them. Each role still looks playable in isolation.
3. Choose **Try Ornn · Top** if that player can cover Ornn. Poppy stays banned. The board finds a full lineup with Gragas in Jungle.
4. **Lock game 2** with the sample opponents. Poppy returns, but Ornn and Gragas are gone. The Game 3 preview already warned about the next collision. Undo to try a different plan.
5. Reset and expand **Which reserve covers more bans?** Adding Ornn to Top covers both critical single bans. Giving Mid another option covers neither. Edit the shortlist to match your players.

To use your own pools, undo the example game, clear the restored bans in the editor, replace the role pools, then enter both teams. Historical games can also be edited directly. All changes live in memory. Reloading discards them.

## What the number means

For each of the 31 nonempty groups of roles, count distinct remaining champions and subtract the number of roles. By Hall's marriage theorem a complete assignment exists exactly when every difference is nonnegative. If the smallest difference is d, removing d + 1 names from that group breaks it. Fewer cannot break any group. A negative difference means coverage is already broken. A separate search returns one legal assignment.

The practice plan tries each proposed addition against the same currently available champions. It ranks options by the number of critical single removals they cover, then recomputes the minimum removal count on the expanded pool. A recommendation is conditional on the coach confirming proficiency. Names are free text. The board checks uniqueness and series history, not champion existence, pick order, the available ban budget, patch restrictions, synergy or player skill. A removal can represent an unavailable pick, even when an opponent cannot legally ban that many champions.

## Evidence

* [Replay the First Stand final](replay.html) or read the [source table](case.md). Across four games the recorded picks were consistent with carrying forward picks only. Keeping expired bans would falsely remove nine of 40 recorded picks. This checks the history rule on one series. It does not measure the teams’ real champion pools.
* [Five role audit](proof/results.json). Each role gets two distinct options drawn from six fictional labels. Counting role permutations once gives 11,628 pool sets. Of these, 3,930 already fail, 6,402 break on a single removal and 1,296 survive every single removal. The script independently checks all six possible single removals per set. The counts describe the generated cases only.
* [PyCharm workflow](AI_SHOWCASE.md). How a second implementation tests the first, and why the checker needed a test of its own.

## Reproduce locally

Development checks used Node 24 and Python 3.9. Only standard libraries are required. Run from the project root.

```sh
node check.cjs
node interaction.cjs
node --test series.test.cjs practice.test.cjs replay.test.cjs
python3 -B -m unittest discover -s proof
python3 -B proof/audit.py
```

The first test exhausts 4,096 three role cases. The interaction checks use a simulated DOM. The Python audit compares independent enumeration with a Node process running the shipped engine. To compare its output with the published result on macOS or Linux, run `python3 -B proof/audit.py | diff - proof/results.json`.

## Credits and limits

Muhammad Ahmad directed this independent project for the Cloud9 × JetBrains hackathon. OpenAI Codex and its coding agents drafted and tested the implementation, interface, documentation and demo. The app runs locally without AI or GRID. No player profiles, live game connection, user study or win forecasts. No affiliation with the teams in the replay.

The [previous edition](https://blog.jetbrains.com/blog/2026/04/16/sky-s-the-limit-hackathon-180-projects-connecting-developers-and-esports/) informed the combination of role pools, draft decisions and a coaching report. Last Flex independently implements a checkable failure, practice comparison and series replay. Original code is available under the [MIT license](LICENSE). Third party names and marks remain with their owners.

Last Flex isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

## A collision that hides from pairwise checks

Enter the five pools below in order. Each letter stands for one different champion. Use H as the bench pick.

| Top | Jungle | Mid | Bot | Support |
| --- | --- | --- | --- | --- |
| A, B | B, C | A, C | D, E | F, G |

Remove B. Top has A, Jungle has C, and Mid has A or C. Any two of the three can play together. All three cannot. Before the removal, practicing H in Top covers all three vulnerable bans. Practicing H in Bot covers zero. This is why the board checks groups larger than pairs.
