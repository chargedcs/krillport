<p align="center">
  <img src="icon.png" width="96" height="96" alt="WRLDillion pixel-art emblem">
</p>

<h1 align="center">WRLDillion</h1>

<p align="center">
  <strong>From the SoundCloud sessions to 999 eternity.</strong><br>
  A Juice WRLD trivia world on <a href="../../README.md">Krillport</a> with 148 sourced prompts and 2,004 accepted answers.
</p>

<p align="center">
  <a href="https://krillport.pages.dev/wrldillion/">Play online</a> ·
  <a href="../../README.md">All worlds</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#topics-and-scoring">Topics &amp; scoring</a> ·
  <a href="#sources">Sources</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="../../UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="../og/wrldillion.png"><img src="../og/wrldillion.png" width="47%" alt="WRLDillion pixel-art twilight Chicago skyline preview card for Juice WRLD trivia on Krillport"></a>
  <a href="../../docs/media/harbour.webp"><img src="../../docs/media/harbour.webp" width="47%" alt="Krillport harbour selector showing WRLDillion alongside the other five worlds"></a>
</p>

<p align="center"><sub>WRLDillion preview card and the Krillport harbour selector.</sub></p>

## How to play

Play WRLDillion directly on [krillport.pages.dev/wrldillion/](https://krillport.pages.dev/wrldillion/), or [run Krillport locally](#play-locally).

Each run deals seven distinct questions from the Juice WRLD bank, with 25 seconds per prompt to enter one accepted answer. Rarer answers score higher—up to 100 points for each question's handpicked gem, for a 700-point maximum.

| Metric | Value |
| --- | --- |
| Topic | Juice WRLD |
| Prompts | 148 |
| Accepted answers | 2,004 |
| Repeat-free Daily cycle | 21 days (rolls over at 00:00 UTC) |
| Progress unit | freestyle bars |

- **Daily** deals the same seven questions to every player for that UTC date and cycles through the full bank without repeats for 21 days.
- **Unlimited** prioritizes prompts you have not played yet in this world and spreads related topics across each run.
- **Recap & Sources** lets you inspect every accepted answer after a run and follow the upstream references below.

## Topics and scoring

Play WRLDillion on Krillport: deep-dive Juice WRLD trivia spanning studio albums, SoundCloud tracks, unreleased vault leaks, producers, collaborators, charts, and career lore.

| Points | Rank |
| --- | --- |
| 10 | SoundCloud Era |
| 15 | Viral Snippet |
| 30 | Studio Session |
| 60 | Vault Diver |
| 85 | One-Take Freestyle |
| 100 | 999 Legend |

Sample prompts from `data/wrldillion.json`:

- Name an official Juice WRLD album, collaborative mixtape, or commercial or SoundCloud EP. *(15 accepted answers)*
- Name a track on Goodbye & Good Riddance (including official streaming reissues and anniversary editions). *(22 accepted answers)*
- Name a track on Future and Juice WRLD’s collaborative mixtape Wrld on Drugs. *(16 accepted answers)*
- Name a track on Death Race for Love (original 2019 album or official Bandit streaming edition). *(23 accepted answers)*
- Name a track on Legends Never Die (original 2020 edition, Smile update, or 5th Anniversary Edition). *(26 accepted answers)*

## Sources

All prompts in WRLDillion cite their source in `data/wrldillion.json`:

- [Wikipedia · Juice WRLD biography and career](https://en.wikipedia.org/wiki/Juice_Wrld)
- [Wikipedia · Juice WRLD discography and certifications](https://en.wikipedia.org/wiki/Juice_Wrld_discography)
- [MusicBrainz · Juice WRLD release catalogue](https://musicbrainz.org/artist/641a64a2-22b4-4a57-b39f-09a09f9a82b5)
- [SoundCloud · Juice WRLD official archive](https://soundcloud.com/uiceheidd)
- [Genius · Juice WRLD lyrics, credits, and samples](https://genius.com/artists/Juice-wrld)
- [RIAA · Gold & Platinum database (Juice WRLD)](https://www.riaa.com/gold-platinum/?tab_active=default-award&se=Juice+WRLD)
- [Billboard · Juice WRLD chart history](https://www.billboard.com/artist/juice-wrld/)
- [Lyrical Lemonade · Cole Bennett music video archive](https://www.lyricallemonade.com/)
- [Live Free 999 · Official memorial fund and foundation](https://livefree999.org/)
- [HBO · Juice WRLD: Into the Abyss documentary](https://www.hbo.com/movies/juice-wrld-into-the-abyss)
- [Interscope Records · Juice WRLD catalogue](https://interscope.com/collections/juice-wrld)
- [Juice WRLD Wiki · Unreleased vault and recording eras](https://juicewrld.fandom.com/wiki/Juice_WRLD_Wiki)

See [Question banks and sources](../../docs/data.md) for how packs are built, validated, and refreshed.

## Play locally

Use Node.js 22 or newer from the repository root:

```sh
npm start
```

Then open [localhost:4173/wrldillion/](http://localhost:4173/wrldillion/). To rebuild static pages, metadata, and per-world READMEs or verify the pack:

```sh
npm run build:pages
npm test
npm run validate
```

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](../../UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](../fonts/OFL.txt). Each cited source retains its own terms for upstream material; see [Data and provenance](../../docs/data.md).
