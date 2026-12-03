# Updating Krillport's answers

From the project root, run `npm run update` with Node 22+ and an internet connection. Then run `npm run validate` and review the Git diff before deploying `public/`. The game only reads bundled files. Scores, typed answers and browser history stay on the device.

## What the command does

| Prompt | Data and identities | Admission and scoring |
|---|---|---|
| CS2 esports teams | Valve's public global standings in the live yearly directories, keyed by team label across dated tables | Best archived rank estimates familiarity. Top 10, 40 and 120 receive 10, 30 and 60 points respectively. Other teams receive 85. Historical teams stay eligible. |
| CS2 collections | ByMykel's English CS2 item catalogue, keyed by collection ID | Accept the full title and its obvious short forms. New collections receive 30 pending review. |
| Flathub apps | Flathub AppStream IDs, public popular collection with monthly installs, and individual metadata for unranked apps | Accept the display name and app ID. At least 30,000, 3,000 and 300 installs earn 10, 30 and 60 points respectively. Smaller measured counts earn 85. Missing counts earn 30. Apps sharing a name use the most familiar tier. |
| Ken Carson albums | MusicBrainz official editions with the artist's ID, grouped by primary-type Album release group | Includes mixtapes with that classification. Each new distinct group receives 30 pending review. |
| Canadian national parks and reserves | Parks Canada's bilingual inventory, using BAID as the identity | Import English names, short forms and French names. New parks receive 30 pending review. |

The pack author's answers override imported scores. Every prompt names a source and its tiering method. An imported answer carries its source and upstream IDs. Each prompt has exactly one editorial gem. Editors can assign the 15-point decoy when a supposedly clever answer is an obvious second choice. The public FAQ describes the original's use of aggregated sources, familiarity data, assisted editorial review and handpicked gems. [Krillion FAQ](https://krillion.io/faq)

The updater reuses HTTP cache validators and short upstream freshness periods where available. It validates every feed and pack before switching the public manifest. A feed failure returns a nonzero exit code and preserves the published bank. Re-run the same command after the upstream recovers. Competing updates use a single lock. If a process was killed, inspect `.krillport-cache/update.lock`, confirm its PID is gone and remove that lock before retrying.

The terminal report lists net additions, changes, removals and ambiguous candidates per live feed. Inspect `.krillport-cache/review.json` for candidates with conflicting aliases and monitored taekwondo reference pages. A changed page needs an editor's interpretation. After reviewing the relevant manual entries against the linked publication, record its reported digest in the indicated `data/review/<source>.sha256` file. A new digest on the next run flags another review. If a publisher blocks collection, the report asks for manual review. Other editorial prompts can be updated directly in their pack at any time.

## Daily editions

The first bank is playable immediately. An updated bank starts on the next UTC day, so two players starting today's daily before and after a deployment get identical answers and scores. Further updates before midnight replace tomorrow's pending edition. Identical output creates no additional edition. Unlimited can use the newest published bank immediately. Keep the manifest and referenced `bank-*.json` files together. Deploy the immutable bank files before switching `index.json`, or deploy the whole site atomically. Serve the manifest with revalidation, e.g. `Cache-Control: no-cache`. Immutable bank files can be cached long-term.

## Authoring a pack

Copy a pack in `data/` to `data/<world-id>.json`. Keep stable lowercase IDs and add at least eight distinct, narrowly worded prompts. Give questions on the same topic a shared optional `group` so the dealer can spread them out. Each prompt uses the following shape. The full six existing files are working examples.

```json
{
  "id": "audio-tools",
  "text": "Name an audio editor on this pack's published list",
  "method": "Editors rank familiarity within desktop audio software.",
  "source": "project-catalogue",
  "answers": [
    {"name":"Audacity","score":10},
    {"name":"Tenacity","aliases":["Tenacity Editor"],"score":100}
  ]
}
```

The world object has `id`, `sources` and `prompts`. Each source has a unique `id`, descriptive `name` and absolute HTTP(S) `url`. Each prompt needs a stable `id`, `text`, `method`, `source` referencing its pack's source list, and an `answers` array. An answer has `name`, numeric `score`, optional `aliases`, and optional `source` to override the prompt default. Accepted scores are 10, 15, 30, 60, 85 and 100. Do not reuse a normalized alias for two answers within one prompt.

Author new prompts with a published, verifiable boundary. Add familiar examples, deep cuts, multilingual aliases and one memorable gem before running the updater. The importer never promotes a record to the gem automatically. If a new prompt has a structured upstream, add its loader and registration in `scripts/sources.mjs`. Return records with stable `id`, `name`, optional `aliases` and a normal numeric tier. Include the source ID and a readable explanation of the ranking signal in the registration. Existing authored prompts work without a loader. Connect the new world to the front-end theme registry and scenery as described in the project README.

`npm run validate` checks both authored packs and every published manifest edition, including each file's digest. `node --test tests/update.test.mjs` exercises additions, name collisions, reviewed tiers, stable daily editions and refresh failures without network access. For a fresh development checkout whose output folder is empty, `node scripts/update.mjs --bundled` bootstraps a game from authored content offline. Use the normal update command for full coverage.
