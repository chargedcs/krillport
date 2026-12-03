# Krillport

Six pixel-art trivia worlds share a harbor. Choose a world, answer seven prompts and travel farther with uncommon answers. A daily run is shared by UTC date. Unlimited serves questions you have yet to see first. Within a run, the deck favors different topics. A guess outside the answer bank leaves the timer running, and close spelling suggestions need a second submission.

## Play locally

With Node.js 22 or newer, run these commands from a terminal:

```sh
cd ~/Projects/krillport
npm start
```

Open http://127.0.0.1:4173. The shipped snapshots and font work without an internet connection. There are no packages to install. To serve a private LAN, set `HOST=0.0.0.0`; set `PORT` to change the port.

## Deploy

Copy the contents of `public/` to a static web host. Publish the entire directory, including the historical bank files. All links are relative, so a subdirectory works too. Upload bank files before updating their index, or deploy the directory as one release. Serve the index and entry page with revalidation so clients see new editions. Players keep their daily status in the current browser profile and origin.

## Refresh the answers

```sh
npm run update
npm run validate
npm test
```

Review the update report and generated diff, then deploy `public/` again. Refreshing the banks is a developer operation. Playing never requires third-party API calls or credentials. The Sources button lists each world’s references; Behind the score explains a particular prompt and reveals its gem. See [data maintenance](docs/data.md) for exact feed behavior and editorial review.

## Add a world

1. Copy a file in `data/` and give the pack a unique lowercase ID. Supply its sources and more than seven distinct, clearly scoped prompts. Give every prompt a ranking method, a source, accepted answers and one 100-point gem. Check that aliases identify exactly one answer within the prompt.
2. Register the same ID in `public/js/worlds.js`, with its display name, topic, accent, journey, units, and six tier names in point order (10, 15, 30, 60, 85, 100).
3. Add the world’s panorama to `public/js/art.js`. The same drawing appears at card and full viewport sizes. Progress ranges from 0 to 1 and time is in seconds.
4. Add a source adapter when the world has a structured feed. Use the updater and validation commands above, then test daily, unlimited and the sources menu. The harbor builds its selector from the world registry.

## Credits

Original game concept and scoring reference: [Krillion](https://krillion.io/faq). Krillport uses original pixel scenes, themed answer banks and independent scores. VT323 by Peter Hull is bundled under the SIL Open Font License in `public/fonts/OFL.txt`.
