# Development

Krillport uses browser JavaScript, CSS, and canvas. Node.js 22 or newer runs the local server, tests, and data updater. Start with `npm start` from the repository root and open [localhost:4173](http://localhost:4173).

## Find what to change

| Area | Files |
| --- | --- |
| Questions, answers, and source references | [data/](../data/) |
| Dealing questions, matching guesses, and scoring | [public/js/game.js](../public/js/game.js) |
| Browser screens, timers, and saved runs | [public/js/app.js](../public/js/app.js) |
| Anonymous first-party usage counts and opt-out | [public/js/stats.js](../public/js/stats.js) and [functions/api/event.js](../functions/api/event.js) |
| Analytics D1 schema, Wrangler config, and CLI report | [db/stats.sql](../db/stats.sql), [wrangler.jsonc](../wrangler.jsonc), and [scripts/stats.mjs](../scripts/stats.mjs) |
| World names, descriptions, and score tiers | [public/js/worlds.js](../public/js/worlds.js) |
| Pixel scenes and layout | [public/js/art.js](../public/js/art.js) and [public/style.css](../public/style.css) |
| Live feed adapters and bank publication | [scripts/sources.mjs](../scripts/sources.mjs) and [scripts/update.mjs](../scripts/update.mjs) |
| Automated tests | [tests/](../tests/) |

The browser loads a versioned bank listed in [public/packs/index.json](../public/packs/index.json). Daily uses the edition for the current UTC date. Unlimited uses the latest edition and stores the prompts already shown in the current browser. The local server serves the same files you would deploy to a static host.

## Edit a question

1. Edit the world's JSON in `data/`. Keep the prompt ID, verify its scope, and update the answer aliases, source, or scoring notes as needed.
2. Run `npm run update` to generate a new bank. The [data guide](data.md) explains editorial review and live imports.
3. Run `npm test` and `npm run validate`. Start an Unlimited run to play the newest edition locally.
4. Review the authored JSON and generated manifest before committing. Commit the referenced new snapshot with the manifest so a fresh checkout is playable.

The updater generates `public/packs/bank-*.json`. Use the authored packs for edits. Keep previously published snapshots available for saved Daily runs.

## Add a world

1. Copy an existing pack in `data/` and choose a unique world ID. Add at least eight distinct prompts, cited sources, and one handpicked 100-point answer per prompt. Set a shared `group` for related prompts.
2. Add the same world ID to `public/js/worlds.js` with its label, accent colour, progression units, and six tiers in the order 10, 15, 30, 60, 85, 100.
3. Add the world's scene in `public/js/art.js`. The renderer uses the same scene for the world card and gameplay. Progress ranges from 0 to 1 and time is in seconds.
4. Run the update and verification commands above. Check that the new card opens in the harbour, both modes start, and the Sources menu shows the pack's references.

## Deploy live

The public instance is hosted on Cloudflare Pages at [krillport.pages.dev](https://krillport.pages.dev). After `npm test` and `npm run validate` pass, publish `public/` (and `functions/api/event.js` via `wrangler.jsonc`) with:

```sh
wrangler pages deploy ./public --project-name krillport --branch main
```

View private aggregate stats from the remote D1 database (`krillport-stats`) by running `npm run stats` from the repository root (pass `-- --days 7` or `-- --all` to adjust the window). Client analytics are gated to `ANALYTICS_HOSTS` in [public/js/stats.js](../public/js/stats.js) (`krillport.pages.dev` by default), so self-hosted or local deployments stay silent unless opted in manually.
