// Adapters return only the fields needed by a particular trivia prompt.
const catalogue =
  "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/collections.json";
const valve =
  "https://api.github.com/repos/ValveSoftware/counter-strike_regional_standings/contents/live";
const flathub = "https://flathub.org/api/v2";
const ken = "860d7dc2-618d-437e-a3bb-7b91c2d40095";
const parks =
  "https://services2.arcgis.com/wCOMu5IS7YdSyPNx/arcgis/rest/services/vw_Places_Public_lieux_public_APCA/FeatureServer/0/query";

function list(value, description) {
  if (!Array.isArray(value) || !value.length)
    throw Error("Missing or empty " + description);
  return value;
}

async function collections({ json }) {
  const data = list(await json(catalogue), "CS2 collections");
  return data.map((item) => {
    const short = item.name.replace(/^The /i, "").replace(/ Collection$/i, "");
    return {
      id: item.id,
      name: item.name,
      aliases: [short, short + " Collection"],
      score: 30,
    };
  });
}

async function rankedTeams({ json, text }) {
  const years = list(await json(valve), "Valve standings years").filter((f) =>
    /^20\d{2}$/.test(f.name),
  );
  const files = [];
  for (const year of years) {
    const entries = list(
      await json(valve + "/" + year.name),
      "Valve snapshot directory",
    );
    files.push(
      ...entries.filter((f) =>
        /^standings_global_\d{4}_\d\d_\d\d\.md$/.test(f.name),
      ),
    );
  }
  const best = new Map();
  for (let i = 0; i < files.length; i += 4) {
    const chunk = files.slice(i, i + 4);
    const documents = await Promise.all(chunk.map((f) => text(f.download_url)));
    for (const [offset, doc] of documents.entries()) {
      let parsed = 0;
      for (const line of doc.split("\n")) {
        const fields = line
          .trim()
          .split("|")
          .map((v) => v.trim());
        if (!/^\d+$/.test(fields[1]) || !fields[3]) continue;
        const rank = Number(fields[1]);
        const name = fields[3].replace(/^\[(.+)\]\(.+\)$/, "$1");
        const key = name.toLowerCase();
        if (!best.has(key) || best.get(key).rank > rank)
          best.set(key, { name, rank });
        parsed++;
      }
      if (!parsed)
        throw Error("Could not parse Valve snapshot " + chunk[offset].name);
    }
  }
  return [...best.entries()].map(([id, { name, rank }]) => ({
    id,
    name,
    score: rank <= 10 ? 10 : rank <= 40 ? 30 : rank <= 120 ? 60 : 85,
  }));
}

async function apps({ json }) {
  const ids = new Set(
    list(await json(flathub + "/appstream"), "Flathub app IDs"),
  );
  const apps = new Map();
  const size = 500;
  let pages = 1;
  for (let page = 1; page <= pages; page++) {
    const data = await json(
      flathub + "/collection/popular?per_page=" + size + "&page=" + page,
    );
    if (
      !Number.isInteger(data.totalPages) ||
      data.totalPages < 1 ||
      data.totalPages > 500
    )
      throw Error("Invalid Flathub pagination");
    pages = data.totalPages;
    for (const item of list(data.hits, "Flathub apps")) {
      if (
        !item.app_id ||
        !item.name ||
        (item.installs_last_month !== null &&
          !Number.isFinite(item.installs_last_month))
      )
        throw Error("Invalid Flathub app");
      if (!ids.has(item.app_id)) continue;
      const count = item.installs_last_month;
      apps.set(item.app_id, {
        id: item.app_id,
        name: item.name,
        aliases: [item.app_id],
        score:
          count === null
            ? 30
            : count >= 30000
              ? 10
              : count >= 3000
                ? 30
                : count >= 300
                  ? 60
                  : 85,
      });
    }
  }
  // New listings can reach AppStream before the monthly install index.
  const missing = [...ids].filter((id) => !apps.has(id));
  for (let i = 0; i < missing.length; i += 4) {
    const batch = missing.slice(i, i + 4);
    const records = await Promise.all(
      batch.map((id) => json(flathub + "/appstream/" + encodeURIComponent(id))),
    );
    records.forEach((r, j) => {
      const id = batch[j];
      if (r.id !== id || typeof r.name !== "string")
        throw Error("Invalid AppStream record " + id);
      apps.set(id, { id, name: r.name, aliases: [id], score: 30 });
    });
  }
  return [...apps.values()];
}

async function albums({ json }) {
  const groups = new Map();
  let count = 1;
  for (let offset = 0; offset < count; offset += 100) {
    if (offset) await new Promise((done) => setTimeout(done, 1100));
    const url =
      "https://musicbrainz.org/ws/2/release?artist=" +
      ken +
      "&status=official&type=album&inc=release-groups%2Bartist-credits&fmt=json&limit=100&offset=" +
      offset;
    const page = await json(url);
    count = page["release-count"];
    if (!Number.isSafeInteger(count) || count < 1)
      throw Error("Unexpected MusicBrainz release count");
    for (const release of list(page.releases, "MusicBrainz releases")) {
      const group = release["release-group"];
      if (release.status !== "Official" || group?.["primary-type"] !== "Album")
        continue;
      if (!release["artist-credit"]?.some((c) => c.artist?.id === ken))
        continue;
      const id = group.id;
      groups.set(id, { id, name: group.title, score: 30 });
    }
  }
  return [...groups.values()];
}

async function nationalParks({ json }) {
  const query = new URLSearchParams({
    where: "1=1",
    outFields: "BAID,PLACE_TYPE_E,DESC_EN,DESC_FR",
    returnGeometry: "false",
    f: "json",
  });
  const data = await json(parks + "?" + query);
  if (data.exceededTransferLimit)
    throw Error("Parks Canada response truncated");
  return list(data.features, "Parks Canada places")
    .map((f) => f.attributes)
    .filter((p) =>
      ["National Park", "National Park Reserve"].includes(p.PLACE_TYPE_E),
    )
    .map((p) => {
      const full = p.DESC_EN.trim();
      const short = full.split(/\s+National Park\b/i)[0];
      return {
        id: String(p.BAID),
        name: short,
        score: 30,
        aliases: [full, full.replace(/ of Canada$/i, ""), p.DESC_FR.trim()],
      };
    });
}

export const adapters = [
  {
    world: "clutchillion",
    prompt: "ranked-teams",
    source: "vrs",
    load: rankedTeams,
    history: true,
    method:
      "Imported teams use their best position in archived Valve global standings. Top 10 earn 10, top 40 earn 30, top 120 earn 60, and the rest earn 85. Reviewed tiers take precedence.",
  },
  {
    world: "clutchillion",
    prompt: "collections",
    source: "cs-items",
    load: collections,
    method:
      "New catalogue entries start at the standard 30 points until an editor reviews their familiarity.",
  },
  {
    world: "penguillion",
    prompt: "flathub-apps",
    source: "flathub",
    load: apps,
    method:
      "Monthly Flathub installs estimate familiarity. At least 30,000 earns 10, 3,000 earns 30, 300 earns 60, and fewer earns 85. Listings without an install count start at 30. Reviewed tiers take precedence.",
  },
  {
    world: "808illion",
    prompt: "ken-albums",
    source: "musicbrainz-ken",
    load: albums,
    method:
      "Official album releases are grouped by MusicBrainz release-group ID. New groups start at 30 points pending editorial scoring.",
  },
  {
    world: "maplellion",
    prompt: "parks",
    source: "parks-canada",
    load: nationalParks,
    method:
      "The Parks Canada inventory supplies English and French names. New parks start at 30 points pending editorial scoring.",
  },
];
