export const owner = "wahwaeknoor-2008";
const DAY = 86400000;
export function dates(snapshot) {
  const start = Date.parse(snapshot.start + "T00:00:00Z");
  return snapshot.counts.map((count, i) => {
    const d = new Date(start + i * DAY),
      iso = d.toISOString().slice(0, 10);
    return { iso, count, weekday: d.getUTCDay(), month: iso.slice(0, 7) };
  });
}
export function summary(days) {
  const peak = days.reduce(
    (best, day) => (day.count > best.count ? day : best),
    days[0],
  );
  return {
    total: days.reduce((s, d) => s + d.count, 0),
    active: days.filter((d) => d.count > 0).length,
    peak,
  };
}
export function dateLabel(
  iso,
  options = { month: "short", day: "numeric", year: "numeric" },
) {
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(iso + "T00:00:00Z"));
}
export function countLabel(n) {
  return (
    n.toLocaleString("en-US") + (n === 1 ? " contribution" : " contributions")
  );
}
