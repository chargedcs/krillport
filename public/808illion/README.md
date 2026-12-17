<p align="center">
  <img src="icon.png" width="96" height="96" alt="808illion pixel-art emblem">
</p>

<h1 align="center">808illion</h1>

<p align="center">
  <strong>From the bedroom studio to the main stage.</strong><br>
  A Rage rap trivia world on <a href="../../README.md">Krillport</a> with 733 sourced prompts and 9,682 accepted answers.
</p>

<p align="center">
  <a href="https://krillport.pages.dev/808illion/">Play online</a> ·
  <a href="../../README.md">All worlds</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#topics-and-scoring">Topics &amp; scoring</a> ·
  <a href="#sources">Sources</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="../../UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="../og/808illion.png"><img src="../og/808illion.png" width="47%" alt="808illion pixel-art concert stage preview card for rage rap trivia on Krillport"></a>
  <a href="../../docs/media/harbour.webp"><img src="../../docs/media/harbour.webp" width="47%" alt="Krillport harbour selector showing 808illion alongside the other five worlds"></a>
</p>

<p align="center"><sub>808illion preview card and the Krillport harbour selector.</sub></p>

## How to play

Play 808illion directly on [krillport.pages.dev/808illion/](https://krillport.pages.dev/808illion/), or [run Krillport locally](#play-locally).

Each run deals seven distinct questions from the Rage rap bank, with 25 seconds per prompt to enter one accepted answer. Rarer answers score higher—up to 100 points for each question's handpicked gem, for a 700-point maximum.

| Metric | Value |
| --- | --- |
| Topic | Rage rap |
| Prompts | 733 |
| Accepted answers | 9,682 |
| Repeat-free Daily cycle | 104 days (rolls over at 00:00 UTC) |
| Progress unit | beats |

- **Daily** deals the same seven questions to every player for that UTC date and cycles through the full bank without repeats for 104 days.
- **Unlimited** prioritizes prompts you have not played yet in this world and spreads related topics across each run.
- **Recap & Sources** lets you inspect every accepted answer after a run and follow the upstream references below.

## Topics and scoring

Play 808illion on Krillport: rage and trap rap trivia covering albums, tracklists, featured guests, producers, collectives, and deep cuts. Score up to 700 points in Daily and Unlimited modes.

| Points | Rank |
| --- | --- |
| 10 | Soundcheck |
| 15 | Deep-Cut Flex |
| 30 | Opening Act |
| 60 | Crowd Surge |
| 85 | Headliner |
| 100 | Blew the Speakers |

Sample prompts from `data/808illion.json`:

- Name a Ken Carson album group with an official album edition on MusicBrainz. *(4 accepted answers)*
- Name a track on Ken Carson’s A Great Chaos (original edition). *(18 accepted answers)*
- Name a track on Yeat’s Up 2 Më (original edition). *(22 accepted answers)*
- Name a track on Playboi Carti’s Whole Lotta Red (original edition). *(24 accepted answers)*
- Name a track on Destroy Lonely’s NO STYLIST (original edition). *(19 accepted answers)*

## Sources

All prompts in 808illion cite their source in `data/808illion.json`:

- [MusicBrainz · Ken Carson discography](https://musicbrainz.org/artist/860d7dc2-618d-437e-a3bb-7b91c2d40095)
- [Ken Carson · A Great Chaos (Apple Music)](https://music.apple.com/us/album/a-great-chaos/1710472300)
- [Yeat · Up 2 Më (Apple Music)](https://music.apple.com/us/album/up-2-m%C3%AB/1675399408)
- [Playboi Carti · Whole Lotta Red (Apple Music)](https://music.apple.com/us/album/whole-lotta-red/1546163603)
- [Destroy Lonely · NO STYLIST (Apple Music)](https://music.apple.com/us/album/no-stylist/1677446690)
- [Ken Carson · Project X (Apple Music)](https://music.apple.com/us/album/project-x/1679849306)
- [Trippie Redd · Trip At Knight (Apple Music)](https://music.apple.com/us/album/trip-at-knight/1711600555)
- [Apple Music · Yeat album discography](https://music.apple.com/us/artist/yeat/1318094493/full-albums)
- [Apple Music · Playboi Carti discography](https://music.apple.com/us/artist/playboi-carti/982372505)
- [Yeat · 2 Alivë (Apple Music)](https://music.apple.com/us/album/2-aliv%C3%AB/1609701608)
- [Yeat · AftërLyfe (Apple Music)](https://music.apple.com/us/album/aft%C3%ABrlyfe/1673618095)
- [Destroy Lonely · If Looks Could Kill (Apple Music)](https://music.apple.com/us/album/if-looks-could-kill/1684644634)
- [Apple Music / iTunes · Rap & rage discography catalogue](https://music.apple.com/)
- [Genius · Rage, trap, and underground rap credits](https://genius.com/tags/rage)

See [Question banks and sources](../../docs/data.md) for how packs are built, validated, and refreshed.

## Play locally

Use Node.js 22 or newer from the repository root:

```sh
npm start
```

Then open [localhost:4173/808illion/](http://localhost:4173/808illion/). To rebuild static pages, metadata, and per-world READMEs or verify the pack:

```sh
npm run build:pages
npm test
npm run validate
```

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](../../UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](../fonts/OFL.txt). Each cited source retains its own terms for upstream material; see [Data and provenance](../../docs/data.md).
