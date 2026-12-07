const fs = require("node:fs");
const { parseCalendar } = require("../docs/api/activity.js");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

async function main() {
  const { dates, summary, dateLabel, countLabel } = await import(
    pathToFileURL(path.join(__dirname, "../docs/activity/data.mjs"))
  );
  const days = dates(parseCalendar(fs.readFileSync(0, "utf8")));
  const year = summary(days),
    months = new Map();
  for (const d of days) {
    if (!months.has(d.month)) months.set(d.month, []);
    months.get(d.month).push(d);
  }
  const lines = [
    "**" +
      countLabel(year.total) +
      "** from " +
      dateLabel(days[0].iso) +
      " through " +
      dateLabel(days.at(-1).iso) +
      ".",
    "",
    "Expand a month to see every day. The bold number is the date and the number below it is the contribution count.",
    "",
  ];
  for (const [month, entries] of Array.from(months).reverse()) {
    const name = dateLabel(month + "-01", { month: "long", year: "numeric" });
    const stats = summary(entries);
    const slots = [...Array(entries[0].weekday).fill(null), ...entries];
    while (slots.length % 7) slots.push(null);
    lines.push(
      month === days.at(-1).month ? "<details open>" : "<details>",
      "<summary><strong>" +
        name +
        "</strong> · " +
        countLabel(stats.total) +
        "</summary>",
      "",
      "| Su | Mo | Tu | We | Th | Fr | Sa |",
      "| :-: | :-: | :-: | :-: | :-: | :-: | :-: |",
    );
    for (let i = 0; i < slots.length; i += 7) {
      const cells = slots
        .slice(i, i + 7)
        .map((d) =>
          d ? "**" + Number(d.iso.slice(-2)) + "**<br>" + d.count : " ",
        );
      lines.push("| " + cells.join(" | ") + " |");
    }
    lines.push("", "</details>", "");
  }
  const filename = path.join(__dirname, "../README.md");
  const original = fs.readFileSync(filename, "utf8");
  const first = "<!-- contribution-days:start -->",
    last = "<!-- contribution-days:end -->";
  const start = original.indexOf(first),
    end = original.indexOf(last);
  if (
    start < 0 ||
    end < start ||
    start !== original.lastIndexOf(first) ||
    end !== original.lastIndexOf(last)
  )
    throw Error("Expected one contribution section in README.md");
  const result =
    original.slice(0, start + first.length) +
    "\n\n" +
    lines.join("\n") +
    "\n" +
    original.slice(end);
  if (result !== original) fs.writeFileSync(filename, result);
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
