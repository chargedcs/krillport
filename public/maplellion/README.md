<p align="center">
  <img src="icon.png" width="96" height="96" alt="Maplellion pixel-art emblem">
</p>

<h1 align="center">Maplellion</h1>

<p align="center">
  <strong>Head north until the aurora fills the sky.</strong><br>
  A Canada trivia world on <a href="../../README.md">Krillport</a> with 667 sourced prompts and 28,996 accepted answers.
</p>

<p align="center">
  <a href="https://krillport.pages.dev/maplellion/">Play online</a> ·
  <a href="../../README.md">All worlds</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#topics-and-scoring">Topics &amp; scoring</a> ·
  <a href="#sources">Sources</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="../../UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="../og/maplellion.png"><img src="../og/maplellion.png" width="47%" alt="Maplellion pixel-art aurora and mountain preview card for Canadian trivia on Krillport"></a>
  <a href="../../docs/media/harbour.webp"><img src="../../docs/media/harbour.webp" width="47%" alt="Krillport harbour selector showing Maplellion alongside the other five worlds"></a>
</p>

<p align="center"><sub>Maplellion preview card and the Krillport harbour selector.</sub></p>

## How to play

Play Maplellion directly on [krillport.pages.dev/maplellion/](https://krillport.pages.dev/maplellion/), or [run Krillport locally](#play-locally).

Each run deals seven distinct questions from the Canada bank, with 25 seconds per prompt to enter one accepted answer. Rarer answers score higher—up to 100 points for each question's handpicked gem, for a 700-point maximum.

| Metric | Value |
| --- | --- |
| Topic | Canada |
| Prompts | 667 |
| Accepted answers | 28,996 |
| Repeat-free Daily cycle | 95 days (rolls over at 00:00 UTC) |
| Progress unit | kilometres |

- **Daily** deals the same seven questions to every player for that UTC date and cycles through the full bank without repeats for 95 days.
- **Unlimited** prioritizes prompts you have not played yet in this world and spreads related topics across each run.
- **Recap & Sources** lets you inspect every accepted answer after a run and follow the upstream references below.

## Topics and scoring

Play Maplellion on Krillport: Canadian trivia covering provinces, national parks, cities, transit stations, hockey, Olympic medallists, history, and culture. Score up to 700 points in Daily and Unlimited modes.

| Points | Rank |
| --- | --- |
| 10 | Trailhead |
| 15 | Scenic Detour |
| 30 | Tree Line |
| 60 | Tundra |
| 85 | Polar Night |
| 100 | Northern Lights |

Sample prompts from `data/maplellion.json`:

- Name a Canadian national park or national park reserve. *(9 accepted answers)*
- Name a Canadian province or territory. *(13 accepted answers)*
- Name a Great Lake that touches Canada. *(4 accepted answers)*
- Name one of the five classic reverse designs the Mint listed in its 2023 circulation tribute. *(5 accepted answers)*
- Name a Canadian city that hosted the Olympics between 1976 and 2010. *(3 accepted answers)*

## Sources

All prompts in Maplellion cite their source in `data/maplellion.json`:

- [Parks Canada · administered places](https://open.canada.ca/data/en/dataset/e1f0c975-f40c-4313-9be2-beb951e35f4e)
- [Discover Canada · Canada’s regions](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/discover-canada/read-online/canadas-regions.html)
- [Environment and Climate Change Canada · large lakes](https://www.canada.ca/en/environment-climate-change/services/science-technology/changing-climate-report-2026/cccr-chapter-5-en.html)
- [Royal Canadian Mint · classic circulation designs](https://www.mint.ca/en/blog/2023-02-2023-obverses)
- [Canadian Olympic Committee · host cities](https://olympic.ca/games/)
- [Canadian Space Agency · Canadian astronauts](https://www.asc-csa.gc.ca/eng/astronauts/)
- [NHL · team directory](https://www.nhl.com/info/teams/)
- [UNESCO · Canadian World Heritage properties](https://whc.unesco.org/en/statesparties/ca)
- [Canadian Heritage · provincial and territorial symbols](https://www.canada.ca/en/canadian-heritage/services/provincial-territorial-symbols-canada.html)
- [Bank of Canada · notes and series](https://www.bankofcanada.ca/banknotes/)
- [Wikipedia · Canadian geography, people, sports, and culture](https://en.wikipedia.org/wiki/Canada)
- [Statistics Canada · Geographic areas and census divisions](https://www.statcan.gc.ca/)
- [The Canadian Encyclopedia · History, culture, and sports](https://www.thecanadianencyclopedia.ca/)
- [Canadian Olympic Committee · Games and medallists](https://olympic.ca/athletes/)

See [Question banks and sources](../../docs/data.md) for how packs are built, validated, and refreshed.

## Play locally

Use Node.js 22 or newer from the repository root:

```sh
npm start
```

Then open [localhost:4173/maplellion/](http://localhost:4173/maplellion/). To rebuild static pages, metadata, and per-world READMEs or verify the pack:

```sh
npm run build:pages
npm test
npm run validate
```

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](../../UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](../fonts/OFL.txt). Each cited source retains its own terms for upstream material; see [Data and provenance](../../docs/data.md).
