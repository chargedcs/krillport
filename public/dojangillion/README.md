<p align="center">
  <img src="icon.png" width="96" height="96" alt="Dojangillion pixel-art emblem">
</p>

<h1 align="center">Dojangillion</h1>

<p align="center">
  <strong>Across the dojang to the black belt.</strong><br>
  A Taekwondo trivia world on <a href="../../README.md">Krillport</a> with 163 sourced prompts and 1,392 accepted answers.
</p>

<p align="center">
  <a href="https://krillport.pages.dev/dojangillion/">Play online</a> ·
  <a href="../../README.md">All worlds</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#topics-and-scoring">Topics &amp; scoring</a> ·
  <a href="#sources">Sources</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="../../UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="../og/dojangillion.png"><img src="../og/dojangillion.png" width="47%" alt="Dojangillion pixel-art training hall preview card for Taekwondo trivia on Krillport"></a>
  <a href="../../docs/media/dojang.webp"><img src="../../docs/media/dojang.webp" width="47%" alt="Dojangillion showing a 100-point Black Belt answer in a pixel-art training hall"></a>
</p>

<p align="center"><sub>Dojangillion preview card and a live 100-point scored round in the pixel-art training hall.</sub></p>

## How to play

Play Dojangillion directly on [krillport.pages.dev/dojangillion/](https://krillport.pages.dev/dojangillion/), or [run Krillport locally](#play-locally).

Each run deals seven distinct questions from the Taekwondo bank, with 25 seconds per prompt to enter one accepted answer. Rarer answers score higher—up to 100 points for each question's handpicked gem, for a 700-point maximum.

| Metric | Value |
| --- | --- |
| Topic | Taekwondo |
| Prompts | 163 |
| Accepted answers | 1,392 |
| Repeat-free Daily cycle | 23 days (rolls over at 00:00 UTC) |
| Progress unit | mat tiles |

- **Daily** deals the same seven questions to every player for that UTC date and cycles through the full bank without repeats for 23 days.
- **Unlimited** prioritizes prompts you have not played yet in this world and spreads related topics across each run.
- **Recap & Sources** lets you inspect every accepted answer after a run and follow the upstream references below.

## Topics and scoring

Play Dojangillion on Krillport: Taekwondo trivia covering Kukkiwon Taegeuk and black-belt poomsae, ITF Chang-Hon patterns, Korean terminology, WT sparring rules, and Olympic history.

| Points | Rank |
| --- | --- |
| 10 | White Belt |
| 15 | Yellow Belt |
| 30 | Green Belt |
| 60 | Blue Belt |
| 85 | Red Belt |
| 100 | Black Belt |

Sample prompts from `data/dojangillion.json`:

- Name a recognized Kukkiwon black-belt poomsae. *(9 accepted answers)*
- Name a stance from Kukkiwon’s seogi terminology. *(9 accepted answers)*
- Name a kick from Kukkiwon’s chagi terminology. *(11 accepted answers)*
- Name a piece of protective equipment worn in WT sparring under the September 2023 rules. *(8 accepted answers)*
- Name a referee command used to start, stop, or resume a WT sparring contest. *(4 accepted answers)*

## Sources

All prompts in Dojangillion cite their source in `data/dojangillion.json`:

- [Kukkiwon Research Institute · recognized poomsae](https://research.kukkiwon.or.kr/society/researchKukkiwon/homepage/boardMedia/11584)
- [Kukkiwon · Taekwondo Technical Terminology](https://www.stevenagetaekwondo.co.uk/downloads/kukkiwon-terminology.pdf)
- [World Taekwondo · Competition Rules and Interpretation (September 2023)](https://www.worldtaekwondo.org/att_file/documents/WT%20Competition%20Rules%20and%20Interpretation_September%201%2C%202023.pdf)
- [Wikipedia · Taekwondo history, forms, and Olympic records](https://en.wikipedia.org/wiki/Taekwondo)
- [Olympics.com · Taekwondo Games and medallists](https://olympics.com/en/sports/taekwondo/)
- [ITF · Twenty-four Chang-Hon patterns](https://en.wikipedia.org/wiki/Chang_Hon)
- [Wikipedia · List of Olympic medalists in taekwondo](https://en.wikipedia.org/wiki/List_of_Olympic_medalists_in_taekwondo)

See [Question banks and sources](../../docs/data.md) for how packs are built, validated, and refreshed.

## Play locally

Use Node.js 22 or newer from the repository root:

```sh
npm start
```

Then open [localhost:4173/dojangillion/](http://localhost:4173/dojangillion/). To rebuild static pages, metadata, and per-world READMEs or verify the pack:

```sh
npm run build:pages
npm test
npm run validate
```

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](../../UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](../fonts/OFL.txt). Each cited source retains its own terms for upstream material; see [Data and provenance](../../docs/data.md).
