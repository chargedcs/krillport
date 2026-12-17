<p align="center">
  <img src="icon.png" width="96" height="96" alt="Clutchillion pixel-art emblem">
</p>

<h1 align="center">Clutchillion</h1>

<p align="center">
  <strong>From spawn and skin drops to the Major stage.</strong><br>
  A Counter-Strike 2 trivia world on <a href="../../README.md">Krillport</a> with 688 sourced prompts and 16,504 accepted answers.
</p>

<p align="center">
  <a href="https://krillport.pages.dev/clutchillion/">Play online</a> ·
  <a href="../../README.md">All worlds</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#topics-and-scoring">Topics &amp; scoring</a> ·
  <a href="#sources">Sources</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="../../UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="../og/clutchillion.png"><img src="../og/clutchillion.png" width="47%" alt="Clutchillion pixel-art preview card for Counter-Strike 2 trivia on Krillport"></a>
  <a href="../../docs/media/harbour.webp"><img src="../../docs/media/harbour.webp" width="47%" alt="Krillport harbour selector showing Clutchillion alongside the other five worlds"></a>
</p>

<p align="center"><sub>Clutchillion preview card and the Krillport harbour selector.</sub></p>

## How to play

Play Clutchillion directly on [krillport.pages.dev/clutchillion/](https://krillport.pages.dev/clutchillion/), or [run Krillport locally](#play-locally).

Each run deals seven distinct questions from the Counter-Strike 2 bank, with 25 seconds per prompt to enter one accepted answer. Rarer answers score higher—up to 100 points for each question's handpicked gem, for a 700-point maximum.

| Metric | Value |
| --- | --- |
| Topic | Counter-Strike 2 |
| Prompts | 688 |
| Accepted answers | 16,504 |
| Repeat-free Daily cycle | 98 days (rolls over at 00:00 UTC) |
| Progress unit | stage lights |

- **Daily** deals the same seven questions to every player for that UTC date and cycles through the full bank without repeats for 98 days.
- **Unlimited** prioritizes prompts you have not played yet in this world and spreads related topics across each run.
- **Recap & Sources** lets you inspect every accepted answer after a run and follow the upstream references below.

## Topics and scoring

Play Clutchillion on Krillport: test your Counter-Strike 2 knowledge across Majors, pro teams, player autographs, weapon skins, cases, collections, and map callouts. Score up to 700 points in Daily and Unlimited modes.

| Points | Rank |
| --- | --- |
| 10 | Spawn |
| 15 | Eco Hero |
| 30 | Contender |
| 60 | Clutch |
| 85 | Grand Finalist |
| 100 | Major Champion |

Sample prompts from `data/clutchillion.json`:

- Name a team that appears in Valve’s archived global live standings. *(9 accepted answers)*
- Name a player in NAVI’s Copenhagen 2024 Major-winning five. *(5 accepted answers)*
- Name one of Spirit’s five Shanghai Major 2024 champions. *(5 accepted answers)*
- Name a player in Vitality’s Austin Major 2025 championship five. *(5 accepted answers)*
- Name a team that reached the IEM Cologne 2024 playoffs. *(6 accepted answers)*

## Sources

All prompts in Clutchillion cite their source in `data/clutchillion.json`:

- [Valve · Counter-Strike Regional Standings](https://github.com/ValveSoftware/counter-strike_regional_standings/tree/main/live)
- [HLTV · PGL Major Copenhagen 2024](https://www.hltv.org/events/7148/pgl-cs2-major-copenhagen-2024)
- [HLTV · Perfect World Shanghai Major 2024](https://www.hltv.org/events/7524/perfect-world-shanghai-major-2024)
- [BLAST · Austin Major](https://blast.tv/cs/tournaments/austin-major-2025-finals/match/829fa25d/the-mongolz-vitality)
- [HLTV · IEM Cologne 2024 event results](https://www.hltv.org/events/7436/iem-cologne-2024)
- [HLTV · IEM Katowice 2025 event results](https://www.hltv.org/events/8034/iem-katowice-2025)
- [HLTV · Top 20 Players of 2024](https://www.hltv.org/players/top20/2024)
- [HLTV · Top 20 Players of 2025](https://www.hltv.org/players/top20/2025)
- [HLTV · BLAST.tv Austin Major 2025](https://www.hltv.org/events/7902/blasttv-austin-major-2025)
- [ByMykel · Counter-Strike 2 item catalogue](https://bymykel.com/CSGO-API/)
- [HLTV · PGL Major Copenhagen 2024 map statistics](https://www.hltv.org/stats/maps?event=7148)
- [Valve · A Call to Arms update](https://steamcommunity.com/games/CSGO/announcements/detail/4064004264605245459)
- [Valve · Counter-Strike 2 update archive](https://store.steampowered.com/news/posts/?appids=730&enddate=1732746561&feed=steam_community_announcements)
- [ByMykel · CS2 weapon skins and finishes](https://bymykel.com/CSGO-API/)
- [ByMykel · CS2 Major team and player stickers](https://bymykel.com/CSGO-API/)
- [HLTV · Counter-Strike events and Top 20 archive](https://www.hltv.org/events/archive)
- [Liquipedia · Counter-Strike Majors and maps](https://liquipedia.net/counterstrike/Majors)

See [Question banks and sources](../../docs/data.md) for how packs are built, validated, and refreshed.

## Play locally

Use Node.js 22 or newer from the repository root:

```sh
npm start
```

Then open [localhost:4173/clutchillion/](http://localhost:4173/clutchillion/). To rebuild static pages, metadata, and per-world READMEs or verify the pack:

```sh
npm run build:pages
npm test
npm run validate
```

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](../../UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](../fonts/OFL.txt). Each cited source retains its own terms for upstream material; see [Data and provenance](../../docs/data.md).
