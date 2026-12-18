import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tiers, worlds } from "../public/js/worlds.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const PUBLIC = join(ROOT, "public");
const DATA = join(ROOT, "data");
const SITE_ORIGIN = "https://krillport.pages.dev";

const WORLD_COPY = {
  clutchillion: {
    description:
      "Play Clutchillion on Krillport: test your Counter-Strike 2 knowledge across Majors, pro teams, player autographs, weapon skins, cases, collections, and map callouts. Score up to 700 points in Daily and Unlimited modes.",
    keywords:
      "Krillport, Clutchillion, Counter-Strike 2 trivia, CS2 trivia, CS2 Major quiz, CS2 skins game, rare answer trivia, daily trivia",
    alt: "Clutchillion pixel-art preview card for Counter-Strike 2 trivia on Krillport",
  },
  penguillion: {
    description:
      "Play Penguillion on Krillport: rare-answer Linux and open-source trivia covering distributions, Flathub apps, CLI tools, kernel subsystems, licences, and developer ecosystems. Score up to 700 points in Daily and Unlimited modes.",
    keywords:
      "Krillport, Penguillion, Linux trivia, open-source quiz, FOSS trivia, Flathub, GNU Coreutils, systemd, rare answer trivia",
    alt: "Penguillion pixel-art server room preview card for Linux and FOSS trivia on Krillport",
  },
  "808illion": {
    description:
      "Play 808illion on Krillport: rage and trap rap trivia covering albums, tracklists, featured guests, producers, collectives, and deep cuts. Score up to 700 points in Daily and Unlimited modes.",
    keywords:
      "Krillport, 808illion, rage rap trivia, hip-hop quiz, Playboi Carti, Yeat, Ken Carson, Travis Scott, rare answer trivia",
    alt: "808illion pixel-art concert stage preview card for rage rap trivia on Krillport",
  },
  maplellion: {
    description:
      "Play Maplellion on Krillport: Canadian trivia covering provinces, national parks, cities, transit stations, hockey, Olympic medallists, history, and culture. Score up to 700 points in Daily and Unlimited modes.",
    keywords:
      "Krillport, Maplellion, Canada trivia, Canadian geography quiz, NHL trivia, Canadian history game, rare answer trivia",
    alt: "Maplellion pixel-art aurora and mountain preview card for Canadian trivia on Krillport",
  },
  dojangillion: {
    description:
      "Play Dojangillion on Krillport: Taekwondo trivia covering Kukkiwon Taegeuk and black-belt poomsae, ITF Chang-Hon patterns, Korean terminology, WT sparring rules, and Olympic history.",
    keywords:
      "Krillport, Dojangillion, Taekwondo trivia, Kukkiwon poomsae, ITF tul, WT sparring rules, Korean martial arts quiz",
    alt: "Dojangillion pixel-art training hall preview card for Taekwondo trivia on Krillport",
  },
  wrldillion: {
    description:
      "Play WRLDillion on Krillport: deep-dive Juice WRLD trivia spanning studio albums, SoundCloud tracks, unreleased vault leaks, producers, collaborators, charts, and career lore.",
    keywords:
      "Krillport, WRLDillion, Juice WRLD trivia, Juice WRLD quiz, unreleased leaks, 999, discography trivia, rare answer trivia",
    alt: "WRLDillion pixel-art twilight Chicago skyline preview card for Juice WRLD trivia on Krillport",
  },
};

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const mdCell = (value) => String(value ?? "").replace(/\|/g, "\\|");

function pickSamplePrompts(prompts, limit = 5) {
  const picked = [];
  const seenGroups = new Set();
  for (const prompt of prompts) {
    const group = prompt.group ?? prompt.id;
    if (seenGroups.has(group)) continue;
    seenGroups.add(group);
    picked.push(prompt);
    if (picked.length >= limit) break;
  }
  return picked;
}

function buildWorldReadme({ id, world, copy, pack, answerCount }) {
  const promptCount = pack.prompts.length;
  const daysPerCycle = Math.floor(promptCount / 7);
  const rightShot =
    id === "dojangillion"
      ? {
          href: "../../docs/media/dojang.webp",
          src: "../../docs/media/dojang.webp",
          alt: "Dojangillion showing a 100-point Black Belt answer in a pixel-art training hall",
          caption: `${world.name} preview card and a live 100-point scored round in the pixel-art training hall.`,
        }
      : {
          href: "../../docs/media/harbour.webp",
          src: "../../docs/media/harbour.webp",
          alt: `Krillport harbour selector showing ${world.name} alongside the other five worlds`,
          caption: `${world.name} preview card and the Krillport harbour selector.`,
        };

  const tierRows = tiers
    .map((pts, i) => `| ${pts} | ${mdCell(world.tiers[i])} |`)
    .join("\n");
  const sampleLines = pickSamplePrompts(pack.prompts, 5)
    .map((p) => `- ${p.text} *(${p.answers.length} accepted answers)*`)
    .join("\n");
  const sourceLines = pack.sources
    .map((s) => `- [${s.name}](${s.url})`)
    .join("\n");

  return `<p align="center">
  <img src="icon.png" width="96" height="96" alt="${esc(world.name)} pixel-art emblem">
</p>

<h1 align="center">${esc(world.name)}</h1>

<p align="center">
  <strong>${esc(world.route)}.</strong><br>
  A ${esc(world.topic)} trivia world on <a href="../../README.md">Krillport</a> with ${promptCount.toLocaleString("en-CA")} sourced prompts and ${answerCount.toLocaleString("en-CA")} accepted answers.
</p>

<p align="center">
  <a href="${SITE_ORIGIN}/${id}/">Play online</a> ·
  <a href="../../README.md">All worlds</a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#topics-and-scoring">Topics &amp; scoring</a> ·
  <a href="#sources">Sources</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="../../UNLICENSE">Unlicense</a>
</p>

<p align="center">
  <a href="../og/${id}.png"><img src="../og/${id}.png" width="47%" alt="${esc(copy.alt)}"></a>
  <a href="${rightShot.href}"><img src="${rightShot.src}" width="47%" alt="${esc(rightShot.alt)}"></a>
</p>

<p align="center"><sub>${esc(rightShot.caption)}</sub></p>

## How to play

Play ${world.name} directly on [krillport.pages.dev/${id}/](${SITE_ORIGIN}/${id}/), or [run Krillport locally](#play-locally).

Each run deals seven distinct questions from the ${world.topic} bank, with 25 seconds per prompt to enter one accepted answer. Rarer answers score higher—up to 100 points for each question's handpicked gem, for a 700-point maximum.

| Metric | Value |
| --- | --- |
| Topic | ${mdCell(world.topic)} |
| Prompts | ${promptCount.toLocaleString("en-CA")} |
| Accepted answers | ${answerCount.toLocaleString("en-CA")} |
| Repeat-free Daily cycle | ${daysPerCycle} days (rolls over at 00:00 UTC) |
| Progress unit | ${mdCell(world.unit)} |

- **Daily** deals the same seven questions to every player for that UTC date and cycles through the full bank without repeats for ${daysPerCycle} days.
- **Unlimited** prioritizes prompts you have not played yet in this world and spreads related topics across each run.
- **Recap & Sources** lets you inspect every accepted answer after a run and follow the upstream references below.

## Topics and scoring

${copy.description}

| Points | Rank |
| --- | --- |
${tierRows}

Sample prompts from \`data/${id}.json\`:

${sampleLines}

## Sources

All prompts in ${world.name} cite their source in \`data/${id}.json\`:

${sourceLines}

See [Question banks and sources](../../docs/data.md) for how packs are built, validated, and refreshed.

## Play locally

Use Node.js 22 or newer from the repository root:

\`\`\`sh
npm start
\`\`\`

Then open [localhost:4173/${id}/](http://localhost:4173/${id}/). To rebuild static pages, metadata, and per-world READMEs or verify the pack:

\`\`\`sh
npm run build:pages
npm test
npm run validate
\`\`\`

## Licence

Krillport's original work is dedicated to the public domain under the [Unlicense](../../UNLICENSE). The bundled VT323 typeface uses the [SIL Open Font License](../fonts/OFL.txt). Each cited source retains its own terms for upstream material; see [Data and provenance](../../docs/data.md).
`;
}

function buildHtml({
  title,
  description,
  keywords,
  canonical,
  themeColor,
  ogTitle,
  ogImage,
  ogAlt,
  jsonLd,
  loadingText,
}) {
  return `<!doctype html>
<html lang="en-CA">
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width,initial-scale=1,viewport-fit=cover"
    />
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="${esc(themeColor)}" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="keywords" content="${esc(keywords)}" />
    <meta name="author" content="Krillport" />
    <meta name="application-name" content="Krillport" />
    <meta name="robots" content="index, follow" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Krillport" />
    <link rel="canonical" href="${esc(canonical)}" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Krillport" />
    <meta property="og:locale" content="en_CA" />
    <meta property="og:title" content="${esc(ogTitle)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${esc(canonical)}" />
    <meta property="og:image" content="${esc(ogImage)}" />
    <meta property="og:image:secure_url" content="${esc(ogImage)}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(ogAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(ogTitle)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${esc(ogImage)}" />
    <meta name="twitter:image:alt" content="${esc(ogAlt)}" />
    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
    <link rel="stylesheet" href="/style.css" />
    <script type="module" src="/js/app.js"></script>
  </head>
  <body>
    <canvas id="scene" aria-hidden="true"></canvas>
    <div class="scan" aria-hidden="true"></div>
    <header>
      <a class="brand" href="/" aria-label="Krillport harbour"
        ><span aria-hidden="true">⚑</span> KRILLPORT</a
      >
      <nav>
        <button id="sources" hidden>Sources</button
        ><button id="repo" aria-label="Source code" title="Source code">&lt;/&gt;</button
        ><button id="help" aria-label="How to play" title="How to play">?</button
        ><button id="audio" aria-label="Turn sound on" aria-pressed="false">
          ♪
        </button>
      </nav>
    </header>
    <main id="app" tabindex="-1"><p class="panel">${esc(loadingText)}</p></main>
    <dialog id="dialogue" aria-labelledby="dialogue-title">
      <div class="dialogue-top">
        <h2 id="dialogue-title"></h2>
        <button id="close" aria-label="Close dialogue">×</button>
      </div>
      <div id="dialogue-body"></div>
    </dialog>
    <noscript
      >Krillport needs JavaScript to run its timer and score answers.</noscript
    >
  </body>
</html>
`;
}

async function main() {
  const counts = {};
  const packs = {};
  const answerCounts = {};
  for (const id of Object.keys(worlds)) {
    const pack = JSON.parse(await readFile(join(DATA, `${id}.json`), "utf8"));
    packs[id] = pack;
    counts[id] = pack.prompts.length;
    answerCounts[id] = pack.prompts.reduce((sum, p) => sum + p.answers.length, 0);
  }

  const totalPrompts = Object.values(counts).reduce((a, b) => a + b, 0);
  const hubDesc = `Six worlds. Seven questions. The rarer your answer, the farther you go. Play Daily and Unlimited rare-answer trivia across ${totalPrompts} prompts in Counter-Strike 2, Linux / FOSS, Rage rap, Canada, Taekwondo, and Juice WRLD.`;

  const hubJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "Krillport",
        url: `${SITE_ORIGIN}/`,
        description: hubDesc,
        inLanguage: "en-CA",
      },
      {
        "@type": "ItemList",
        name: "Krillport Worlds",
        itemListElement: Object.entries(worlds).map(([id, w], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${w.name} (${w.topic})`,
          url: `${SITE_ORIGIN}/${id}/`,
        })),
      },
    ],
  };

  await writeFile(
    join(PUBLIC, "index.html"),
    buildHtml({
      title: "Krillport · Rare-answer arcade",
      description: hubDesc,
      keywords:
        "Krillport, rare-answer trivia, daily trivia game, Counter-Strike 2 trivia, Linux trivia, rage rap trivia, Canada trivia, Taekwondo trivia, Juice WRLD trivia",
      canonical: `${SITE_ORIGIN}/`,
      themeColor: "#071626",
      ogTitle: "Krillport · Rare-answer arcade",
      ogImage: `${SITE_ORIGIN}/og/harbour.png`,
      ogAlt:
        "Krillport pixel-art harbour scene with six rare-answer trivia worlds",
      jsonLd: hubJsonLd,
      loadingText: "Opening the harbour…",
    }),
  );

  for (const [id, w] of Object.entries(worlds)) {
    const copy = WORLD_COPY[id];
    const dir = join(PUBLIC, id);
    await mkdir(dir, { recursive: true });
    const worldJsonLd = {
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: `${w.name} · Krillport`,
      alternateName: w.name,
      description: copy.description,
      url: `${SITE_ORIGIN}/${id}/`,
      image: `${SITE_ORIGIN}/og/${id}.png`,
      genre: ["Trivia", "Arcade"],
      gamePlatform: "Web browser",
      applicationCategory: "Game",
      operatingSystem: "Any",
      inLanguage: "en-CA",
      isPartOf: {
        "@type": "WebSite",
        name: "Krillport",
        url: `${SITE_ORIGIN}/`,
      },
    };
    await writeFile(
      join(dir, "index.html"),
      buildHtml({
        title: `${w.name} · ${w.topic} · Krillport`,
        description: `${copy.description} (${counts[id]} prompts, ${Math.floor(counts[id] / 7)} repeat-free daily runs per cycle.)`,
        keywords: copy.keywords,
        canonical: `${SITE_ORIGIN}/${id}/`,
        themeColor: w.colour,
        ogTitle: `${w.name} · ${w.topic} · Krillport`,
        ogImage: `${SITE_ORIGIN}/og/${id}.png`,
        ogAlt: copy.alt,
        jsonLd: worldJsonLd,
        loadingText: `Opening ${w.name}…`,
      }),
    );
    await writeFile(
      join(dir, "README.md"),
      buildWorldReadme({
        id,
        world: w,
        copy,
        pack: packs[id],
        answerCount: answerCounts[id],
      }),
    );
  }

  const manifest = {
    name: "Krillport · Rare-answer arcade",
    short_name: "Krillport",
    description: hubDesc,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#071626",
    theme_color: "#071626",
    lang: "en-CA",
    categories: ["games", "entertainment", "education"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
    shortcuts: Object.entries(worlds).map(([id, w]) => ({
      name: w.name,
      short_name: w.name,
      description: `${w.topic} · ${w.route}`,
      url: `/${id}/`,
      icons: [
        { src: `/${id}/icon.png`, sizes: "96x96", type: "image/png" },
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
    })),
  };
  await writeFile(
    join(PUBLIC, "site.webmanifest"),
    JSON.stringify(manifest, null, 2) + "\n",
  );

  await writeFile(
    join(PUBLIC, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`,
  );

  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE_ORIGIN}/`, priority: "1.0", changefreq: "daily" },
    ...Object.keys(worlds).map((id) => ({
      loc: `${SITE_ORIGIN}/${id}/`,
      priority: "0.9",
      changefreq: "daily",
    })),
  ];
  const sitemap =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
      )
      .join("\n") +
    `\n</urlset>\n`;
  await writeFile(join(PUBLIC, "sitemap.xml"), sitemap);

  const headers = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/index.html
  Cache-Control: no-cache

/*/index.html
  Cache-Control: no-cache

/packs/index.json
  Cache-Control: no-cache

/packs/bank-*.json
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/og/*
  Cache-Control: public, max-age=604800
`;
  await writeFile(join(PUBLIC, "_headers"), headers);

  const redirects = `/tickrillion /clutchillion/ 301
/tickrillion/* /clutchillion/ 301
`;
  await writeFile(join(PUBLIC, "_redirects"), redirects);

  const routes = {
    version: 1,
    include: ["/api/*"],
    exclude: [],
  };
  await writeFile(
    join(PUBLIC, "_routes.json"),
    JSON.stringify(routes, null, 2) + "\n",
  );

  console.log(
    `Built index.html, ${Object.keys(worlds).length} world pages and READMEs, site.webmanifest, robots.txt, sitemap.xml, _headers, _redirects, and _routes.json.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
