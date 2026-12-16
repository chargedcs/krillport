# Krillport

A self-hostable rare-answer trivia arcade for six communities. The harbour opens at the waterline with six destinations. Small pixel sprites, layered scenery, a restrained scanline texture, outlined lettering, and cyan and coral interface accents carry through the game. Create original art. Offer keyboard input, mobile layouts, visible focus, a sound toggle, and reduced-motion reveals.

## Worlds

| Destination | Questions | Score journey and top award |
|---|---|---|
| Clutchillion | CS2 teams, rosters, tournaments and Major history | Qualifier booth to Major stage and trophy |
| Tickrillion | CS2 maps, modes, items and collections | Spawn to round win and Ace |
| Penguillion | Linux distributions, software, desktop environments and FOSS projects | Boot through to a desktop and Upstream Accepted |
| 808illion | Rage rap artists, producers, records and releases | Bedroom setup to main stage and Blew the Speakers |
| Dojangillion | WT sparring, techniques, equipment and Kukkiwon poomsae | Cross a training hall through belt markers to Black Belt |
| Maplellion | Canadian geography, parks, cities and culture | Travel north to the northern lights |

## Play

Daily selects seven distinct prompts per world from a versioned bank. All players see the same run for a given world and UTC date. Unlimited deals fresh shuffled runs. Start each world with more than seven eligible prompts. Show the mode before the clock starts. Each prompt allows 25 seconds and one answer. Blank timeouts and misses earn zero. Normalize punctuation, accents and case, support aliases, and restrict typo matching when candidates are ambiguous. After submission the answer and sprite travel through the world past tier markers before revealing the score. A continue button starts the next round. End with seven results and a total out of 700. Persist daily progress locally, including the deadline, selected prompts and scoring snapshot, so reloads cannot restart the clock or change a result. Provide a sources menu in each world.

## Answer banks and updates

Use prompt-specific named sources, durable IDs when available, explicit aliases, and per-answer provenance. Use packs with precomputed tiers of 10, 15, 30, 60, 85 and 100. The 15-point tier is an editorial choice for a familiar obscure-sounding answer. Choose one achievable gem per prompt. Document the familiarity proxy or review method for every prompt. A tournament rank can be a useful proxy within a specific prompt. Avoid assigning a rare tier simply because a record was recently added.

A single developer command refreshes the bundled banks. Each source adapter fetches changed data when supported, validates its expected schema, and merges into the relevant prompts by identity. Preserve aliases, reviewed overrides and valid historical answers where the wording admits history. Keep dated or current-only prompts consistent with the stated reference date. Use a local curated file for sources that require human interpretation, such as WT rule changes; show which sources need review. Distinguish accepted additions from pending candidates. A failed or empty fetch must leave the published bank usable. Output a concise additions, changes and failures report. Validate every pack before activation and keep a daily bank pinned across same-day deployments. Repeated runs against identical sources must give identical output.

Candidate sources include Valve Regional Standings, a structured CS2 item catalogue, distribution package and project catalogues, MusicBrainz discographies of selected artists, Kukkiwon and WT publications, and official Canadian open data. Verify coverage during implementation. Scope prompts to what their sources can support. Add source URLs and attribution to each pack, and show the sources behind a scored prompt after its reveal. No user data needs to leave the browser during play.

## Approaches and delivery

The selected approach combines a shared daily run with unlimited play from rotating banks. Individually authoring 42 new prompts every day would need ongoing editorial work. Ship checked-in snapshots with static HTML, CSS and JavaScript, served by one local command or any static server. Build-time refresh avoids credentials, databases or live third-party services for players. Default to local delivery with self-hosting instructions. Provide a pack schema, working example, and validation command for adding a seventh world.

Verify scoring, alias collisions, timeouts, deterministic daily selection, unlimited selection, saved progress and safe refresh failures. Play through the production UI, check each world and its sources, and inspect mobile and desktop layouts. Research reference: https://krillion.io/faq .

Each pack defines names and scenery milestones for every scoring tier. Exercise the update path with an upstream addition: verify it becomes playable for the right prompt, retains its source, and leaves existing editorial overrides intact.
