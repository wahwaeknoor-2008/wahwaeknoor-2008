const assert = require("node:assert/strict");
const test = require("node:test");
const { parseCalendar } = require("../docs/api/activity.js");

function calendar(length, skip = -1) {
  const cells = [];
  const tips = [];
  for (let i = 0; i < length; i++) {
    if (i === skip) continue;
    const date = new Date(Date.UTC(2025, 11, 28 + i)).toISOString().slice(0, 10);
    cells.push(`<td id="d${i}" data-date="${date}"></td>`);
    const label = i === 1 ? "1 contribution" : `${i || "No"} contributions`;
    tips.push(`<tool-tip for="d${i}">${label} on ${date}</tool-tip>`);
  }
  return cells.reverse().join("") + tips.join("");
}

test("accepts every end weekday of the GitHub contribution grid", () => {
  for (let length = 365; length <= 371; length++) {
    assert.deepEqual(parseCalendar(calendar(length)), {
      start: "2025-12-28",
      counts: Array.from({ length }, (_, i) => i),
    });
  }
});

test("rejects short, oversized, gapped and duplicate date ranges", () => {
  for (const html of [
    calendar(364),
    calendar(372),
    calendar(371, 100),
    calendar(368).replace('data-date="2026-12-30"', 'data-date="2026-12-29"'),
  ]) {
    assert.throws(() => parseCalendar(html), /Incomplete calendar range/);
  }
});

test("rejects a day without a matching count", () => {
  const html = calendar(368).replace('for="d0"', 'for="unknown"');
  assert.throws(() => parseCalendar(html), /Incomplete calendar day/);
});
