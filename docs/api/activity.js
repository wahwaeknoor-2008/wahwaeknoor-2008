const snapshot = require("../activity/snapshot.json");
const publicCalendar =
  "https://github.com/users/wahwaeknoor-2008/contributions";

function attribute(tag, name) {
  return tag.match(new RegExp("(?:^|\\s)" + name + '="([^"]+)"'))?.[1];
}
// GitHub publishes exact counts in accessible, English-language tooltips.
// Match by the referenced cell ID rather than relying on weekday-first HTML order.
function parseCalendar(html) {
  const countsByCell = new Map();
  for (const tip of html.matchAll(
    /<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi,
  )) {
    const text = tip[2].replace(/<[^>]+>/g, " ").trim();
    const count = /^(No|[\d,]+) contributions? on\s/i.exec(text);
    if (count)
      countsByCell.set(
        attribute(tip[1], "for"),
        count[1] === "No" ? 0 : Number(count[1].replaceAll(",", "")),
      );
  }
  const days = [];
  for (const cell of html.matchAll(/<td\b[^>]+>/gi)) {
    const date = attribute(cell[0], "data-date");
    if (!date) continue;
    const count = countsByCell.get(attribute(cell[0], "id"));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isSafeInteger(count))
      throw Error("Incomplete calendar day");
    days.push({ date, count });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  // GitHub shows 52 full weeks plus Sunday through today in the last column.
  if (
    days.length < 365 ||
    days.length > 53 * 7 ||
    days.some(
      (d, i) =>
        i && Date.parse(d.date) - Date.parse(days[i - 1].date) !== 86400000,
    )
  )
    throw Error("Incomplete calendar range");
  return { start: days[0].date, counts: days.map((d) => d.count) };
}
let cached,
  expires = 0,
  pending;
async function latest() {
  if (cached && Date.now() < expires) return cached;
  if (!pending)
    pending = (async () => {
      const response = await fetch(publicCalendar, {
        headers: {
          "User-Agent": "Eknoor-Profile-Calendar",
          "Accept-Language": "en-US",
        },
        signal: AbortSignal.timeout(4500),
      });
      if (!response.ok) throw Error("Calendar unavailable");
      const data = parseCalendar(await response.text());
      cached = data;
      expires = Date.now() + 60 * 60 * 1000;
      return data;
    })().finally(() => {
      pending = null;
    });
  return pending;
}
module.exports = async function activity(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }
  const view = req.query.view || "data";
  if (!["data", "cover", "still", "pocket", "pocket-still"].includes(view))
    return res.status(400).end("Unknown calendar view");
  let data,
    usedFallback = false;
  try {
    data = await latest();
  } catch {
    data = cached || snapshot;
    usedFallback = true;
  }
  res.setHeader(
    "Cache-Control",
    "public, max-age=" + (usedFallback ? 60 : 600),
  );
  res.setHeader(
    "Vercel-CDN-Cache-Control",
    usedFallback
      ? "public, s-maxage=120"
      : "public, s-maxage=3600, stale-while-revalidate=86400",
  );
  if (view === "data")
    return res
      .status(200)
      .json({ ...data, source: usedFallback ? "saved" : "github" });
  const { cover } = await import("../activity/cover.mjs");
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res
    .status(200)
    .send(
      cover(data, {
        mobile: view.startsWith("pocket"),
        still: view.includes("still"),
      }),
    );
};
module.exports.parseCalendar = parseCalendar;
