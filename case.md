# First Stand 2025 final

[Open the replay](replay.html) or [return to rehearsal](index.html). On 16 March 2025, Hanwha Life Esports (HLE) beat Karmine Corp (KC) 3 to 1 in the [final](https://gol.gg/game/stats/64957/page-summary/).

## What carrying bans forward would remove

[Riot’s Full Fearless rules](https://lolesports.com/en-AU/news/fst-2025-primer) lock earlier picks for both teams. The ten normal bans expire each game. Both checks apply current bans to the recorded lineups. The naive check also keeps every earlier ban. Each row starts from the real game history, even when that check would reject a pick.

| Player record | Picks locked before / after | Picks only blocked | Picks + bans blocked | HLE affected | KC affected |
|---|---:|---:|---:|---|---|
| [G1](https://gol.gg/game/stats/64957/page-fullstats/) | 0 / 10 | 0 | 0 | None | None |
| [G2](https://gol.gg/game/stats/64958/page-fullstats/) | 10 / 20 | 0 | 3 | Skarner, Varus | Ezreal |
| [G3](https://gol.gg/game/stats/64959/page-fullstats/) | 20 / 30 | 0 | 5 | Ashe | Sejuani, Viktor, Jhin, Rell |
| [G4](https://gol.gg/game/stats/64960/page-fullstats/) | 30 / 40 | 0 | 1 | Vi | None |
| Series | 0 / 40 | 0 of 40 | 9 of 40 | 4 picks | 5 picks |

The [public scoreboard](https://www.reddit.com/r/leagueoflegends/comments/1jcjf5r/hanwha_life_esports_vs_karmine_corp_first_stand/) records KC banning Vi in G1, G2 and G3. HLE’s G4 jungle pick counts once despite those three bans.

The replay uses `series.js` with HLE as ours throughout, including G3 on red. The counts measure eligibility of recorded role assignments in this final alone. Run `node replay.test.cjs` from LastFlex.
