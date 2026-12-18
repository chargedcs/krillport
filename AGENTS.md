# Working on Krillport

Start with [the development guide](docs/development.md) for the code map and [the data guide](docs/data.md) for bank changes. After a handoff or context reset, check `git status -sb` and the recent commits before editing. For bank work, also check `public/packs/index.json` to see which editions are active and pending.

## Keep these behaviours intact

- The game runs from static files in `public/`. Play, scoring, and saved runs stay in the browser. The Node server is a local convenience.
- Live anonymous, cookieless usage metrics (`functions/api/event.js` + `public/js/stats.js` -> D1 `STATS_DB` via `wrangler.jsonc`) are gated to `ANALYTICS_HOSTS` (`krillport.pages.dev` by default), never store cookies, IPs, User-Agents, or gameplay answers, honour GPC/DNT and in-app opt-out, and stay silent on `localhost` and unconfigured hosts. View private totals from the repository root with `npm run stats`.
- A rejected guess leaves the prompt and deadline in place. A spelling suggestion takes a second submission to confirm. Only a timeout scores zero.
- Every run has seven distinct prompts. Unlimited prioritizes unseen prompts and spreads out related topics. Daily uses the bank for that UTC date.
- Edit source-backed questions in `data/`, keep prompt IDs stable, and regenerate with `npm run update`. Commit the generated manifest and new snapshot together. Keep previously published snapshots available because saved runs refer to them by filename.
- Use Node.js 22 or newer. Run `npm test` and `npm run validate` for game or data changes. Test visible gameplay changes in the browser.

## Live deployment

- The public instance is hosted on Cloudflare Pages (`krillport` project) at `https://krillport.pages.dev`.
- After verifying game or bank changes (`npm test && npm run validate`), deploy `public/` to update the live site:

```sh
wrangler pages deploy ./public --project-name krillport --branch main
```

- On NixOS where `node`/`wrangler` are not in `PATH`, run via `HOME=/home/sou nix-shell -p wrangler --run "wrangler pages deploy ./public --project-name krillport --branch main"`. Wrangler OAuth is authenticated under `/home/sou`, and the `cloudflare_cloudflare` MCP server is also available.
- Keep `public/_routes.json` limited to `/api/*` so static assets never incur Functions invocations. Query private D1 usage stats from the repository root with `HOME=/home/sou nix-shell -p nodejs_22 wrangler --run "npm run stats"`.

## Commit identity

For commits made by Gemini/Antigravity, set the identity on that command so each commit credits Gemini as both author and committer and the maintainer's Git configuration stays intact.

```sh
git -c user.name=Gemini -c user.email=200291788+gemini-code-assist@users.noreply.github.com commit -m "Describe the change"
```
