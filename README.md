<p align="center">
  <img src="docs/media/krillport-logo.png" width="96" height="96" alt="Krillport pixel-art lighthouse">
</p>

<h1 align="center">Krillport</h1>

<p align="center">
  <strong>Six worlds. Seven questions. The rarer your answer, the farther you go.</strong><br>
  A browser trivia arcade inspired by <a href="https://krillion.io/">Krillion</a>, with original pixel art and sourced questions.
</p>

<p align="center">
  <a href="https://krillport.pages.dev">Play online</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="#self-host-or-deploy">Deploy</a> ·
  <a href="docs/development.md">Development</a> ·
  <a href="UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="docs/media/harbour.webp"><img src="docs/media/harbour.webp" width="47%" alt="Krillport harbour beneath a pixel lighthouse, with six worlds to choose from"></a>
  <a href="docs/media/dojang.webp"><img src="docs/media/dojang.webp" width="47%" alt="Dojangillion showing a 100-point Black Belt answer in a pixel-art training hall"></a>
</p>

<p align="center"><sub>The harbour selector and a scored answer in Dojangillion, captured in Firefox.</sub></p>

## How to play

Play the public instance at [krillport.pages.dev](https://krillport.pages.dev), or [run it locally](#play-locally).

Pick a world and type one answer per question. You have 25 seconds to find something that fits. If the game doesn't recognize a guess, you can try again while the clock runs. When it finds a close spelling, submit the suggestion again to confirm it. Rarer answers earn more points, up to 100 for each question's handpicked gem.

- **Daily** gives players the same seven questions in each world and rolls over at midnight UTC. Your progress is saved in your browser, and each world card displays how many repeat-free daily runs remain in its current cycle.
- **Unlimited** serves questions you haven't seen first. Each world has its own history, and a run never shows the same question twice.
- **Sources** lists each world's references. The recap lets you browse accepted answers and see how each prompt was scored.

| World | Topic | Play |
| --- | --- | --- |
| [Clutchillion](public/clutchillion/) | Counter-Strike 2 esports, Majors, maps, weapons, skins, and items | [Play](https://krillport.pages.dev/clutchillion/) |
| [Penguillion](public/penguillion/) | Linux, open-source software, CLI tools, and developer ecosystems | [Play](https://krillport.pages.dev/penguillion/) |
| [808illion](public/808illion/) | Rage and trap rap albums, tracks, guest credits, and collectives | [Play](https://krillport.pages.dev/808illion/) |
| [Maplellion](public/maplellion/) | Canadian geography, culture, sports, history, and institutions | [Play](https://krillport.pages.dev/maplellion/) |
| [Dojangillion](public/dojangillion/) | Taekwondo forms, Korean terminology, Olympic history, and sparring rules | [Play](https://krillport.pages.dev/dojangillion/) |
| [WRLDillion](public/wrldillion/) | Juice WRLD released discography, unreleased vault leaks, and career trivia | [Play](https://krillport.pages.dev/wrldillion/) |

## Play locally

Use Node.js 22 or newer. The project has no npm dependencies.

```sh
npm start
```

Run the command from the repository root, then open [localhost:4173](http://localhost:4173). The bundled questions work offline once the local server is running.

## Self-host or deploy

**Static host.** Publish the contents of `public/` with `index.html` at the web root. Keep `packs/index.json` and every bank file it references together. A build command, database, and API keys are unnecessary. Configure revalidation for `index.html` and `packs/index.json` so browsers see new releases. Publish the directory in one deployment when your host supports it.

**Cloudflare Pages.** The public instance is hosted on Cloudflare Pages at [krillport.pages.dev](https://krillport.pages.dev). Pure static Cloudflare Pages deployments without analytics only need `public/` (omit or delete `wrangler.jsonc` and `functions/`).

If you want the same private, cookieless D1 counts on your own Cloudflare Pages deployment, all analytics code is included under the [Unlicense](UNLICENSE):

1. Create a D1 database and apply the schema:
   ```sh
   npx wrangler d1 create krillport-stats
   npx wrangler d1 execute krillport-stats --remote --file db/stats.sql
   ```
2. Put your returned `database_id` into [wrangler.jsonc](wrangler.jsonc).
3. Add your HTTPS hostname to `ANALYTICS_HOSTS` in [public/js/stats.js](public/js/stats.js).
4. Deploy with `npx wrangler pages deploy ./public --project-name <project> --branch main`, and inspect your private report from the repository root with `npm run stats` (or `npm run stats -- --all`).

**Cloudflare Workers Static Assets.** From an authenticated Wrangler session, run the command below from the repository root. Cloudflare supplies a public `workers.dev` address. [Cloudflare deployment guide](https://developers.cloudflare.com/workers/static-assets/get-started/)

```sh
npx wrangler deploy --assets ./public --name krillport
```

**Your own server.** Point a static server such as Caddy or Nginx at `public/`. To try the included Node server on your LAN, run `HOST=0.0.0.0 PORT=4173 npm start` and visit the host's LAN address on port 4173 from another device.

## Develop and refresh

```sh
npm run build:pages
npm test
npm run validate
npm run update
```

Tests and validation use the bundled data. `npm run build:pages` regenerates the hub, per-world landing pages, SEO/PWA metadata, and each game's `README.md`. The updater uses the internet to refresh structured sources and flags editorial sources for review. Inspect the changes, then redeploy `public/`. Refreshed data enters the next UTC Daily. Unlimited can use the newest edition immediately.

- [Development guide](docs/development.md) maps the codebase and walks through a first change.
- [Question banks and sources](docs/data.md) covers the pack format, feed adapters, and editorial review.

## Privacy

Anonymous, cookieless aggregate counts (daily unique visits, started worlds and modes, and completed runs) are enabled by default only on `krillport.pages.dev` (`ANALYTICS_HOSTS` in [public/js/stats.js](public/js/stats.js)), via a first-party Cloudflare Pages Function ([functions/api/event.js](functions/api/event.js)) and private D1 database ([db/stats.sql](db/stats.sql)). No cookies, third-party trackers, IP addresses, browser fingerprints, typed answers, or scores are stored. Daily unique deduplication uses an ephemeral salt rotated and purged after midnight UTC, honours Global Privacy Control and Do Not Track signals, and includes an in-app opt-out toggle. Self-hosted and `localhost` copies send nothing and show no privacy footer unless you manually add your hostname to `ANALYTICS_HOSTS`; the full analytics implementation is open source under the [Unlicense](UNLICENSE) for anyone who wants to enable it on their own host.

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](public/fonts/OFL.txt). The question banks cite their upstream sources, whose own terms apply to their material. [Data and provenance](docs/data.md)
