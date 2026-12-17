<p align="center">
  <img src="icon.png" width="96" height="96" alt="Penguillion pixel-art emblem">
</p>

<h1 align="center">Penguillion</h1>

<p align="center">
  <strong>From the boot prompt to an upstream merge.</strong><br>
  A Linux / FOSS trivia world on <a href="../../README.md">Krillport</a> with 652 sourced prompts and 18,835 accepted answers.
</p>

<p align="center">
  <a href="https://krillport.pages.dev/penguillion/">Play online</a> ·
  <a href="../../README.md">All worlds</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#topics-and-scoring">Topics &amp; scoring</a> ·
  <a href="#sources">Sources</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="../../UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="../og/penguillion.png"><img src="../og/penguillion.png" width="47%" alt="Penguillion pixel-art server room preview card for Linux and FOSS trivia on Krillport"></a>
  <a href="../../docs/media/harbour.webp"><img src="../../docs/media/harbour.webp" width="47%" alt="Krillport harbour selector showing Penguillion alongside the other five worlds"></a>
</p>

<p align="center"><sub>Penguillion preview card and the Krillport harbour selector.</sub></p>

## How to play

Play Penguillion directly on [krillport.pages.dev/penguillion/](https://krillport.pages.dev/penguillion/), or [run Krillport locally](#play-locally).

Each run deals seven distinct questions from the Linux / FOSS bank, with 25 seconds per prompt to enter one accepted answer. Rarer answers score higher—up to 100 points for each question's handpicked gem, for a 700-point maximum.

| Metric | Value |
| --- | --- |
| Topic | Linux / FOSS |
| Prompts | 652 |
| Accepted answers | 18,835 |
| Repeat-free Daily cycle | 93 days (rolls over at 00:00 UTC) |
| Progress unit | boot blocks |

- **Daily** deals the same seven questions to every player for that UTC date and cycles through the full bank without repeats for 93 days.
- **Unlimited** prioritizes prompts you have not played yet in this world and spreads related topics across each run.
- **Recap & Sources** lets you inspect every accepted answer after a run and follow the upstream references below.

## Topics and scoring

Play Penguillion on Krillport: rare-answer Linux and open-source trivia covering distributions, Flathub apps, CLI tools, kernel subsystems, licences, and developer ecosystems. Score up to 700 points in Daily and Unlimited modes.

| Points | Rank |
| --- | --- |
| 10 | Power On |
| 15 | Distro Hopper |
| 30 | Bootloader |
| 60 | Kernel Space |
| 85 | Maintainer |
| 100 | Upstream Accepted |

Sample prompts from `data/penguillion.json`:

- Name an application listed on Flathub. *(10 accepted answers)*
- Name a CPU architecture officially supported at the launch of Debian 12. *(9 accepted answers)*
- Name an official Ubuntu 24.04 LTS desktop flavour (besides standard Ubuntu). *(10 accepted answers)*
- Name a command in GNU Coreutils’ “Output of entire files” section. *(7 accepted answers)*
- Name one of the six main applications in the LibreOffice suite. *(6 accepted answers)*

## Sources

All prompts in Penguillion cite their source in `data/penguillion.json`:

- [Flathub · Linux app catalogue](https://flathub.org/apps)
- [Debian · Bookworm release architectures](https://www.debian.org/releases/bookworm/)
- [Debian · release index](https://www.debian.org/releases/)
- [Ubuntu · flavour listing](https://wiki.ubuntu.com/Ubuntu_flavors)
- [GNU · Coreutils manual](https://www.gnu.org/software/coreutils/manual/coreutils.html)
- [The Document Foundation · LibreOffice applications](https://www.libreoffice.org/discover/what-is-libreoffice/)
- [Linux kernel · major subsystem documentation](https://docs.kernel.org/filesystems/)
- [Git · Everyday Git](https://git-scm.com/docs/giteveryday)
- [NixOS · stable release notes](https://nixos.org/manual/nixos/stable/release-notes)
- [Open Source Initiative · licences by category](https://opensource.org/licenses/category)
- [Wikidata · Free and open-source software index](https://www.wikidata.org/wiki/Q341)
- [ArchWiki · List of applications](https://wiki.archlinux.org/title/List_of_applications)
- [The Open Group · POSIX.1-2024 Utilities](https://pubs.opengroup.org/onlinepubs/9799919799/)
- [CNCF · Cloud Native Interactive Landscape](https://landscape.cncf.io/)
- [IANA · Service Name and Port Number Registry](https://www.iana.org/assignments/service-names-port-numbers/)

See [Question banks and sources](../../docs/data.md) for how packs are built, validated, and refreshed.

## Play locally

Use Node.js 22 or newer from the repository root:

```sh
npm start
```

Then open [localhost:4173/penguillion/](http://localhost:4173/penguillion/). To rebuild static pages, metadata, and per-world READMEs or verify the pack:

```sh
npm run build:pages
npm test
npm run validate
```

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](../../UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](../fonts/OFL.txt). Each cited source retains its own terms for upstream material; see [Data and provenance](../../docs/data.md).
